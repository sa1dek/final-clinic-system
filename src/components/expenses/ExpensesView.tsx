import React, { useState, useEffect, useCallback } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Plus, Trash2, CheckSquare, Square, Wallet } from "lucide-react";
import { NewExpenseModal } from "./NewExpenseModal";
import "./ExpensesView.css";

interface Expense {
  id: string;
  name: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  employee_name: string | null;
}

export const ExpensesView: React.FC = () => {
  const { language, tenant } = useApp();
  const isArabic = language === "ar";
  const currency = tenant?.settings?.currency || "EGP";
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedDate, setSelectedDate] = useState("");
  const [loadError, setLoadError] = useState(false);

  const fetchExpenses = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(false);
    setExpenses([]);
    try {
      const res = await apiClient.get("/expenses/", {
        params: selectedDate ? { expense_date: selectedDate } : {},
        signal,
      });
      setExpenses(res.data);
    } catch (err) {
      if (signal?.aborted) return;
      console.error(err);
      setExpenses([]);
      setLoadError(true);
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    const controller = new AbortController();
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    void fetchExpenses(controller.signal);
    return () => controller.abort();
  }, [fetchExpenses]);

  const visibleTotal = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIds(new Set());
  };

  const toggleSelectExpense = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === expenses.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(expenses.map((e) => e.id)));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const confirmMsg = isArabic
      ? `هل أنت متأكد من حذف ${selectedIds.size} مصروف؟`
      : `Delete ${selectedIds.size} expenses?`;

    if (window.confirm(confirmMsg)) {
      try {
        await apiClient.post("/expenses/bulk-delete", {
          expense_ids: Array.from(selectedIds),
        });
        setIsSelectionMode(false);
        setSelectedIds(new Set());
        fetchExpenses();
      } catch (error) {
        console.error("Failed to delete expenses", error);
      }
    }
  };

  const getCategoryName = (cat: string) => {
    const categories: any = {
      supplies: isArabic ? "مستلزمات طبية" : "Supplies",
      rent: isArabic ? "إيجار" : "Rent",
      utilities: isArabic ? "كهرباء ومياه" : "Utilities",
      salaries: isArabic ? "رواتب" : "Salaries",
      maintenance: isArabic ? "صيانة" : "Maintenance",
      other: isArabic ? "أخرى" : "Other",
    };
    return categories[cat] || cat;
  };

  const formatDate = (dateString: string) => dateString.split("T")[0];

  return (
    <div className="expenses-container">
      <div className="expenses-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "المصروفات والمالية" : "Expenses & Finance"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? `إجمالي المصروفات المسجلة: ${expenses.length}`
              : `Total recorded: ${expenses.length}`}
          </p>
        </div>

        <div className="header-actions">
          {isSelectionMode ? (
            <>
              <button className="btn-outline" onClick={toggleSelectionMode}>
                {isArabic ? "إلغاء" : "Cancel"}
              </button>
              <button
                className="btn-danger-solid"
                onClick={handleBulkDelete}
                disabled={selectedIds.size === 0}
              >
                <Trash2 size={18} />{" "}
                {isArabic
                  ? `حذف المحدد (${selectedIds.size})`
                  : `Delete Selected (${selectedIds.size})`}
              </button>
            </>
          ) : (
            <>
              <button
                className="btn-danger-outline"
                onClick={toggleSelectionMode}
              >
                <Trash2 size={18} />{" "}
                {isArabic ? "مسح المصروفات" : "Delete Expenses"}
              </button>
              <button
                className="btn-primary"
                onClick={() => setIsModalOpen(true)}
              >
                <Plus size={18} />{" "}
                {isArabic ? "تسجيل مصروف جديد" : "New Expense"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="expenses-date-summary">
        <label htmlFor="expense-date-filter">{isArabic ? "عرض مصروفات تاريخ محدد" : "Filter expenses by date"}
          <input id="expense-date-filter" type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
        </label>
        {selectedDate && <button type="button" className="btn-outline" onClick={() => setSelectedDate("")}>{isArabic ? "عرض الكل" : "Show all"}</button>}
        <div className="expenses-total-card"><span>{selectedDate ? (isArabic ? `إجمالي ${selectedDate}` : `Total for ${selectedDate}`) : (isArabic ? "إجمالي السجلات المعروضة" : "Total shown")}</span><strong>{new Intl.NumberFormat("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(visibleTotal)} {currency}</strong></div>
      </div>

      {isSelectionMode && (
        <div className="selection-toolbar">
          <button className="select-all-btn" onClick={toggleSelectAll}>
            {selectedIds.size === expenses.length && expenses.length > 0 ? (
              <CheckSquare size={18} />
            ) : (
              <Square size={18} />
            )}
            {isArabic ? "تحديد الكل" : "Select All"}
          </button>
          <span className="selection-count">
            {isArabic
              ? `تم تحديد ${selectedIds.size}`
              : `${selectedIds.size} selected`}
          </span>
        </div>
      )}

      <div className="table-card">
        {loadError && <div className="expenses-load-error" role="alert">
          <span>{isArabic ? "تعذر تحميل المصروفات لهذا الاختيار." : "Could not load expenses for this selection."}</span>
          <button type="button" className="btn-outline" onClick={() => void fetchExpenses()}>{isArabic ? "إعادة المحاولة" : "Try again"}</button>
        </div>}
        <table className="expenses-table">
          <thead>
            <tr>
              {isSelectionMode && <th style={{ width: "40px" }}></th>}
              <th>{isArabic ? "اسم المصروف" : "Name"}</th>
              <th>{isArabic ? "التصنيف" : "Category"}</th>
              <th>{isArabic ? "المبلغ" : "Amount"}</th>
              <th>{isArabic ? "التاريخ" : "Date"}</th>
              <th>{isArabic ? "الموظف" : "Employee"}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={isSelectionMode ? 6 : 5} className="text-center">
                  {isArabic ? "جاري التحميل..." : "Loading..."}
                </td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={isSelectionMode ? 6 : 5} className="text-center">
                  <div className="empty-state">
                    <Wallet size={32} color="#A0AEC0" />
                    <p>
                      {isArabic
                        ? "لا توجد مصروفات مسجلة."
                        : "No expenses recorded."}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              expenses.map((expense) => (
                <tr
                  key={expense.id}
                  className={selectedIds.has(expense.id) ? "selected-row" : ""}
                >
                  {isSelectionMode && (
                    <td>
                      <input
                        type="checkbox"
                        className="visit-checkbox"
                        checked={selectedIds.has(expense.id)}
                        onChange={() => toggleSelectExpense(expense.id)}
                      />
                    </td>
                  )}
                  <td className="font-bold text-dark">{expense.name}</td>
                  <td>
                    <span className="badge-category">
                      {getCategoryName(expense.category)}
                    </span>
                  </td>
                  <td className="font-bold text-teal">
                    {Number(expense.amount).toFixed(2)} {currency}
                  </td>
                  <td>{formatDate(expense.date)}</td>
                  <td>{expense.employee_name || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <NewExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onExpenseAdded={fetchExpenses}
      />
    </div>
  );
};
