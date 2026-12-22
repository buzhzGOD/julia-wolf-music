import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]


class WorkflowConfigTests(unittest.TestCase):
    def test_catalog_workflow_uses_unique_artifact_name_across_reruns(self):
        workflow = (ROOT / ".github/workflows/update-catalog.yml").read_text()
        unique = "github-pages-${{ github.run_attempt }}"
        self.assertEqual(workflow.count(unique), 2)
        self.assertIn("deploy:\n    needs: build", workflow)
        self.assertLess(workflow.index("upload-pages-artifact"), workflow.index("deploy-pages"))


if __name__ == "__main__":
    unittest.main()
