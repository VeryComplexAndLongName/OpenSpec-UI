## ADDED Requirements

### Requirement: Production HTML parsing

Web research SHALL parse HTML without executing page code or loading embedded resources. Its production delivery SHALL exclude the vulnerable Cheerio parser chain.

#### Scenario: HTML includes hidden content and nested tables

- **WHEN** a fetched article contains hidden content and a table nested in a cell
- **THEN** the hidden content is omitted and the nested table contributes only text to the outer Markdown table
