# Make.com workflow

Purpose: document the completed and successfully tested Make.com baseline for Customer Feedback Triage. The supplied project brief records a 20-row test execution.

## Module sequence

1. **Google Sheets — Search Rows** retrieves review rows.
2. **HTTP — Make a request** sends review text to Google Gemini.
3. **JSON — Parse JSON** parses the response.
4. **Google Sheets — Update a Row** writes results to the corresponding original row.

The baseline has no loops or error-handling branch. The schedule was set to 15 minutes, but the scenario was inactive in the supplied screenshot. Describe the evidence as a successful test execution, not as an active scheduled automation.

## Blueprint status

[`Feedback Triage Agent.sanitized.blueprint.json`](Feedback%20Triage%20Agent.sanitized.blueprint.json) is the portfolio copy. It retains the workflow structure while replacing Make connection references, spreadsheet and sheet identifiers, and email-shaped connection labels. The sanitized file parses as valid JSON, but it is not ready to run until connections and sheet selections are configured again in Make.com.

The original `Feedback Triage Agent.blueprint.json` remains local and is listed in the repository `.gitignore`. Do not add or publish the original export. The sanitized copy is not a substitute for reviewing future exports before sharing them.
