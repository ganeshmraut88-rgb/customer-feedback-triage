# Project Brief: AI-Powered Customer Feedback Triage

## 1. Project summary

**Project name:** AI-Powered Customer Feedback Triage\
**Primary implementation:** Make.com --- completed and successfully
tested\
**AI model:** Google Gemini\
**Input and output store:** Google Sheets\
**Sample size tested:** 20 customer review rows

The workflow reads customer reviews from Google Sheets, sends review
text to Gemini for structured classification, parses the JSON response,
and updates the corresponding original spreadsheet row.

## 2. Problem statement

Customer reviews are often stored as free-text comments. Manually
reading and categorising them takes time and makes it harder to
consistently identify sentiment, issue severity, recurring themes, and
customer feature requests.

## 3. Product objective

Automate the first stage of customer feedback triage so each review
receives structured tags and the results are stored alongside the
original review.

## 4. Completed Make.com workflow

The baseline scenario contains exactly four modules, with no loops and
no error-handling branch:

1.  **Google Sheets --- Search Rows:** retrieves customer review rows.
2.  **HTTP --- Make a request:** sends review text to the Google Gemini
    API.
3.  **JSON --- Parse JSON:** converts Gemini's structured JSON response
    into fields.
4.  **Google Sheets --- Update a Row:** writes classification results
    back to the corresponding original row.

The supplied execution evidence showed 20 items processed through each
of the four modules.

The scenario editor showed a 15-minute schedule selected but the
scenario status was **Inactive** at the time of the screenshot. Describe
this as a successful test execution, not as a currently active scheduled
automation.

## 5. Classification schema

The output fields are:

  Field               Meaning
  ------------------- ---------------------------------------------
  `theme`             Main feedback category
  `sentiment`         Positive, Neutral, or Negative
  `severity`          Low, Medium, or High
  `feature_request`   Boolean indicator (TRUE/FALSE)
  `description`       Feature request description when applicable

The Make.com guide's allowed themes are: Delivery, Taste, Packaging,
Pricing, App/Website, Customer Service, and Other.

The guide specifies sentiment values Positive, Neutral, and Negative,
and severity values Low, Medium, and High. Preserve the original
prompt's rules in documentation; do not silently change the
classification logic.

For feature requests, the guide uses a nested object with `is_request`
(Boolean) and `description` (text). When no feature request exists, the
description may be empty in the original Make.com design.

## 6. Sample dataset findings

The supplied 20-row Google Sheets output contains:

  Measure                              Count
  ---------------------------------- -------
  Total reviews                           20
  Negative sentiment                      10
  Neutral sentiment                        5
  Positive sentiment                       5
  High severity                            5
  Medium severity                          5
  Low severity                            10
  Feature requests identified              7
  Reviews without feature requests        13

These are counts from the supplied sample only. They are not claims
about all customers, classification accuracy, time savings, or business
impact.

## 7. Current spreadsheet mapping note

In the supplied output, `feature_request` contains TRUE/FALSE and the
feature-request description appears in the `processed` column. This is a
current implementation detail that should be documented accurately.

A suggested future schema improvement is to add a dedicated
`description` column and reserve `processed` for a processing status
such as Yes/No. Do not claim this improvement has already been
implemented.

## 8. Portfolio deliverables

Prepare these items:

-   `README.md` --- project overview and setup/documentation.
-   `make-workflow/` --- sanitised Make.com blueprint export, only after
    it is exported and inspected.
-   `sample-data/` --- synthetic or anonymised CSV data.
-   `screenshots/` --- actual screenshots of Make.com execution, Google
    Sheets output, and Gemini response.
-   `PROJECT_BRIEF.md` --- this source brief.

## 9. README structure

Create a clear, recruiter-friendly README with:

1.  Project title and short description
2.  Problem statement
3.  Product objective
4.  Solution overview
5.  Workflow architecture
6.  Four Make.com modules and their responsibilities
7.  AI classification schema
8.  Technology stack
9.  Example input and output
10. Testing and validation
11. Screenshots (use placeholders until real images are added)
12. Repository structure
13. Security and privacy notes
14. Future enhancements
15. Link to the full Notion case study

Notion case study:
https://app.notion.com/p/431cd497dafe81829d10db3ca2d8680b

## 10. GitHub repository structure

Target structure:

``` text
product-ai-automation-portfolio/
├── README.md
├── .gitignore
├── customer-feedback-triage/
│   ├── README.md
│   ├── PROJECT_BRIEF.md
│   ├── make-workflow/
│   ├── sample-data/
│   └── screenshots/
└── ai-product-evaluation/
    └── README.md
```

Keep this repository focused on the projects documented in its root README.

## 11. Security and privacy requirements

-   Never commit API keys, access tokens, OAuth credentials, cookies, or
    `.env` files.
-   Inspect workflow exports for embedded secrets before committing.
-   Do not publish real customer names, personal information, or private
    review text.
-   Use synthetic or anonymised sample data for public examples.
-   Keep the Make.com scenario editor URL private. Do not include
    private editing links in the public README.
-   A public share link may be added only if the owner confirms it is
    safe and accessible to visitors.

## 12. Codex instructions

When working in this repository:

1.  Read this `PROJECT_BRIEF.md` before making changes.
2.  Inspect existing files before editing.
3.  Propose changes and explain which files will be created or modified.
4.  Do not overwrite existing files without approval.
5.  Do not fabricate workflow exports, screenshots, test results, or
    metrics.
6.  Keep implementation status and evidence claims accurate.
7.  Use placeholders for evidence that has not yet been supplied.
8.  Validate Markdown links and relative image paths.
9.  Do not run `git push`, publish a repository, or expose files
    publicly without the owner's explicit approval.
10. Before suggesting a commit, inspect the changed files for secrets
    and personal data.

## 13. Current TODO checklist

-   [ ] Review and finalise project README.
-   [ ] Export Make.com blueprint.
-   [ ] Inspect and sanitise Make.com blueprint.
-   [ ] Add actual Make.com workflow screenshot.
-   [ ] Add actual Google Sheets output screenshot.
-   [ ] Add Gemini response screenshot with secrets removed.
-   [ ] Create synthetic/anonymised sample CSV.
-   [ ] Review all files for privacy and secrets.
-   [ ] Publish only after owner approval.
