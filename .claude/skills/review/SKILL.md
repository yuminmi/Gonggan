
---
name: review
description: Review code for correctness, security, performance, and maintainability.
disable-model-invocation: true
---

# Code Review

Review the requested code or current Git diff.

## Review Criteria

- Functional correctness
- Potential bugs and edge cases
- Security vulnerabilities
- Error handling
- Performance bottlenecks
- Code readability
- Maintainability
- Architecture consistency
- Test coverage

## Severity Levels

- Critical: Security vulnerabilities or severe failures.
- High: Significant functional problems.
- Medium: Maintainability or reliability concerns.
- Low: Minor improvements and style issues.

## Output

For each finding, provide:

- Severity
- File and line number
- Problem
- Reason
- Suggested improvement

Prioritize meaningful findings over stylistic preferences.
Do not invent problems to fill the report.
Do not modify code unless explicitly requested.
Write the review in Korean.
  