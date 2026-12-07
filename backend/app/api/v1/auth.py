from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text

from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.role import Role
from app.models.user import User
from app.schemas.auth import SignupRequest, Token, UserResponse
from app.core.security import get_password_hash, verify_password, create_access_token
from app.api.deps import get_current_user

router = APIRouter()


class LoginJSONRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
async def signup(payload: SignupRequest, db: AsyncSession = Depends(get_db)):
    """
    Register a new clinic (Tenant), create its Owner Role (with all permissions),
    and create the Owner User.
    """
    # 1. Check if subdomain or email already exists
    existing_tenant = await db.execute(
        select(Tenant).where(Tenant.subdomain == payload.tenant.subdomain)
    )
    if existing_tenant.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Subdomain already taken")

    existing_user = await db.execute(
        select(User).where(User.email == str(payload.owner.email).strip().lower())
    )
    if existing_user.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    # 2. Create Tenant
    new_tenant = Tenant(
        name=payload.tenant.name,
        subdomain=payload.tenant.subdomain,
        specialty=payload.tenant.specialty,
        plan="trial",
    )
    db.add(new_tenant)
    await db.flush()  # Get tenant ID

    await db.execute(
        text("SELECT set_config('app.current_tenant', :tenant_id, true)"),
        {"tenant_id": str(new_tenant.id)},
    )

    # 3. Create Clinic Owner Role with ALL permissions ("*")
    owner_role = Role(
        tenant_id=new_tenant.id,
        name="Clinic Owner",
        description="Default role with absolute full permissions",
        permissions=["*"],
        is_system=True,
    )
    db.add(owner_role)
    await db.flush()  # Get role ID

    # 4. Create Owner User
    new_user = User(
        tenant_id=new_tenant.id,
        role_id=owner_role.id,
        email=str(payload.owner.email).strip().lower(),
        password_hash=get_password_hash(payload.owner.password),
        full_name=payload.owner.full_name,
        is_super_admin=False,
    )
    db.add(new_user)
    await db.commit()

    # 5. Generate Token
    access_token = create_access_token(
        subject=new_user.id,
        tenant_id=new_tenant.id,
        is_super_admin=new_user.is_super_admin,
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/login", response_model=Token)
async def login(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Authenticate user (supports form data with username/email + password, as well as JSON)
    and return a JWT access token.
    """
    email_value: Optional[str] = None
    password_value: Optional[str] = None

    content_type = (request.headers.get("content-type") or "").lower()

    if "application/json" in content_type:
        try:
            raw_body = await request.json()
            parsed = LoginJSONRequest(**raw_body)
            email_value = str(parsed.email).strip().lower()
            password_value = parsed.password
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid login JSON payload",
            )
    else:
        form = await request.form()
        raw_user = form.get("username") or form.get("email")
        raw_pass = form.get("password")
        if raw_user is not None:
            email_value = str(raw_user).strip().lower()
        if raw_pass is not None:
            password_value = str(raw_pass)

    if not email_value or not password_value:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Email/username and password are required",
        )

    result = await db.execute(select(User).where(User.email == email_value))
    user = result.scalar_one_or_none()

    if not user or not verify_password(password_value, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(status_code=401, detail="Inactive user")

    access_token = create_access_token(
        subject=user.id, tenant_id=user.tenant_id, is_super_admin=user.is_super_admin
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """
    Get current logged-in user details along with their role and permissions.
    """
    return current_user
