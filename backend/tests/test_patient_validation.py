import unittest

from pydantic import ValidationError

from app.schemas.patient import PatientCreate


class PatientValidationTests(unittest.TestCase):
    def test_new_patient_requires_a_phone_number(self):
        with self.assertRaises(ValidationError):
            PatientCreate(first_name="Mona", last_name="Ali")

    def test_phone_number_is_stored_as_digits_only(self):
        patient = PatientCreate(
            first_name="Mona",
            last_name="Ali",
            phone="(+20) 100-123-4567",
        )

        self.assertEqual(patient.phone, "201001234567")

    def test_phone_number_must_have_a_valid_length(self):
        with self.assertRaises(ValidationError):
            PatientCreate(first_name="Mona", last_name="Ali", phone="1234")


if __name__ == "__main__":
    unittest.main()
