import unittest

from quantinuum_adapter.core import AdapterError, validate_manifest


class ManifestGuardTests(unittest.TestCase):
    def valid(self):
        return {
            "provider": "unconfigured",
            "execution": "not_submitted",
            "evidenceClass": "computational_request_only",
            "createdAt": "2026-12-02T00:00:00Z",
            "safety": {
                "biologicalExposure": False,
                "dnaModification": False,
                "interventionControl": False,
            },
        }

    def test_accepts_non_submitted_manifest_and_returns_digest(self):
        digest = validate_manifest(self.valid())
        self.assertEqual(len(digest), 64)

    def test_rejects_submission_state(self):
        item = self.valid()
        item["execution"] = "submitted"
        with self.assertRaises(AdapterError):
            validate_manifest(item)

    def test_rejects_biological_controls(self):
        item = self.valid()
        item["safety"]["biologicalExposure"] = True
        with self.assertRaises(AdapterError):
            validate_manifest(item)

    def test_rejects_provider_configuration_until_review(self):
        item = self.valid()
        item["provider"] = "quantinuum"
        with self.assertRaises(AdapterError):
            validate_manifest(item)


if __name__ == "__main__":
    unittest.main()
