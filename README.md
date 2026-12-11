# AI-Powered Customer Feedback Triage

A Make.com workflow that uses Google Gemini to classify customer reviews and writes the structured result back to the matching Google Sheets row. The Make.com workflow has been successfully tested with 20 review rows. The scenario was inactive in the supplied screenshot, so this documents a successful test execution, not a currently active scheduled automation.

[![Portfolio validation](https://github.com/ganeshmraut88-rgb/customer-feedback-triage/actions/workflows/portfolio-validation.yml/badge.svg?branch=main)](https://github.com/ganeshmraut88-rgb/customer-feedback-triage/actions/workflows/portfolio-validation.yml)

> **Evidence and privacy:** A sanitized Make.com blueprint is included. The original export is excluded from Git. Existing screenshots still need privacy review before public sharing.

## Problem statement

Customer reviews are often stored as free-text comments. Manually reading and categorising them takes time and makes it harder to identify sentiment, issue severity, recurring themes, and feature requests consistently.

## Product objective

Automate the first stage of customer feedback triage so each review receives structured tags and the classification is stored alongside the original review. The workflow organizes feedback for review; its classifications are not a substitute for human judgment.

## Solution overview

The Make.com scenario retrieves review rows from Google Sheets, sends review text to Google Gemini through an HTTP request, parses Gemini's JSON response, and updates the matching original row. The supplied execution evidence records 20 items processed through each of the four modules.

## Workflow architecture

```text
Google Sheets: Search Rows
        ↓
HTTP: Make a request to Google Gemini
        ↓
JSON: Parse JSON
        ↓
Google Sheets: Update a Row
```

The baseline scenario contains exactly four modules. It has no loops and no error-handling branch. The schedule was set to every 15 minutes in the screenshot, while the scenario status was **Inactive**. Do not interpret the schedule selection as an active automation.

## Interactive prototype

[Open the interactive feedback triage demo](https://ganeshmraut88-rgb.github.io/customer-feedback-triage/).

Click **Run once** to simulate the four steps using the sanitized Make.com blueprint and 20 synthetic review rows. The demo applies simple local rules to create illustrative labels, displays the results in a spreadsheet-style table, and can download them as an Excel workbook. It does **not** execute the Make.com scenario, call Gemini, or read/write Google Sheets. The labels are not model output, validated outcomes, or an accuracy benchmark.

### Make.com modules

1. **Google Sheets — Search Rows:** Retrieves customer review rows for processing.
2. **HTTP — Make a request:** Sends review text to the Google Gemini API and receives the model response. The scenario uses an API-key connection configured in Make; no credential value belongs in this repository.
3. **JSON — Parse JSON:** Converts Gemini's structured response into fields that can be mapped to the output columns.
4. **Google Sheets — Update a Row:** Writes the classification back to the corresponding original spreadsheet row.

## AI classification schema

The original Make.com prompt requests a JSON object with this structure:

```json
{
  "theme": "Delivery | Taste | Packaging | Pricing | App/Website | Customer Service | Other",
  "sentiment": "Positive | Neutral | Negative",
  "severity": "Low | Medium | High",
  "feature_request": {
    "is_request": true,
    "description": "Short description of the requested feature"
  }
}
```

`feature_request.is_request` is a boolean. When it is false, the original design may return an empty description. Preserve the original prompt's allowed values and classification rules; do not silently substitute another taxonomy. The prompt specifies that severity is Low or Medium unless sentiment is Negative, in which case it may be Low, Medium, or High.

## Technology stack

- **Make.com** for workflow orchestration
- **Google Sheets** for review input and row-level output
- **Google Gemini** for review classification, called through Make.com's HTTP module
- **JSON parsing** for mapping the model response to sheet fields

## Example input and output

An illustrative synthetic input is available in [sample data](sample-data/sample-reviews.csv). It is not the Google Sheets dataset used for the reported sample counts and is not a benchmark.

The supplied spreadsheet screenshot shows the output fields `theme`, `sentiment`, `severity`, `feature_request`, and `processed`, alongside the review ID and source review. In that output, `feature_request` holds TRUE/FALSE and the feature request description is stored in `processed`. This is the current mapping recorded in the project brief.

## Testing and sample findings

The supplied project evidence records a successful Make.com test with 20 review rows. The sample counts recorded in the brief are:

| Measure | Count |
| --- | ---: |
| Total reviews | 20 |
| Negative sentiment | 10 |
| Neutral sentiment | 5 |
| Positive sentiment | 5 |
| High severity | 5 |
| Medium severity | 5 |
| Low severity | 10 |
| Feature requests identified | 7 |
| Reviews without feature requests | 13 |

These are counts from the supplied sample only. They do not measure classification accuracy, time saved, business impact, or the distribution of all customer feedback.

## Workflow Screenshots & Evidence

### 1. Make.com scenario overview

![Make.com scenario overview](screenshots/Workflow1.png)

The scenario contains Google Sheets Search Rows, HTTP, JSON Parse JSON, and Google Sheets Update a Row. The screenshot shows a 15-minute schedule selected while the scenario is **Inactive**. The project brief records a successful test with 20 items processed through each module; this is test evidence, not an active scheduled automation.

### 2. Workflow stages

1. **Google Sheets — Search Rows:** Retrieves review rows. A standalone module screenshot is not available; the module appears in the scenario overview above.

2. **HTTP — Make a request to Gemini:**

   ![Gemini HTTP module configuration](screenshots/JSON.png)

   This screenshot shows the HTTP request configuration and mapped review text. It displays API-key authentication and a named Make connection; the API key itself is not shown.

3. **JSON — Parse JSON:** Parses Gemini's response. A standalone module screenshot is not available; the module appears in the scenario overview above.

4. **Google Sheets — Update a Row:** Writes classifications to the matching review row. A standalone module configuration screenshot is not available; sample output is shown below.

### 3. Successful test execution

![Make.com execution indicators](screenshots/Workflow1.png)

The project brief records 20 items processed through each of the four modules. The screenshot shows the scenario's module run indicators. Its schedule is inactive, so it documents a test run rather than a live scheduled automation.

### 4. Sample classification results

![Sample Google Sheets classification results](screenshots/Feedback1.png)

This learning-purpose example shows the spreadsheet output fields for theme, sentiment, severity, feature-request status, and the feature-request description in `processed`. The project owner confirmed that this data is for learning purposes.

## Workflow export

The sanitized Make.com blueprint is available in [make-workflow](make-workflow/README.md). The original export is excluded from Git because it contains connection references, spreadsheet identifiers, and email-shaped connection labels. The sanitized copy replaces these values and must be reconnected before it can run. See [screenshots/README.md](screenshots/README.md) for the image inventory and [make-workflow/README.md](make-workflow/README.md) for blueprint details.

## Repository structure

```text
customer-feedback-triage/
├── README.md
├── PROJECT_BRIEF (1).md       # Source brief currently in this workspace
├── make-workflow/              # Make.com blueprint and documentation
├── prototype/                  # Interactive local-only workflow simulation
├── sample-data/                # Synthetic illustrative CSV data
└── screenshots/                # Existing screenshots pending privacy review
```

## Security and privacy

- Never commit API keys, access tokens, OAuth credentials, cookies, or `.env` files.
- Inspect and sanitize workflow exports before publishing; exports can contain connection references or other sensitive configuration.
- Do not publish customer names, personal information, private review text, or private spreadsheet/scenario links.
- Use synthetic or approved, anonymized data in public examples.
- Keep the Make.com scenario editor URL private. Add a public share link only after the owner confirms it is safe and accessible.

## Future enhancements

- Add a dedicated `description` column for feature request details and reserve `processed` for a status such as Yes/No. This is a proposed improvement, not an implemented change.
- Consider an explicit status/error field and recovery path in a future workflow revision; the current Make.com baseline has no error-handling branch.
- Evaluate classification quality against human-reviewed examples before making accuracy claims.

## Full case study

See the [Notion case study](https://app.notion.com/p/431cd497dafe81829d10db3ca2d8680b).
