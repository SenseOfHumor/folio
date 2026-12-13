# Security reports

Do not post sensitive documents, credentials, exploit payloads, or private deployment URLs in public issues.

Use the repository's **Security → Report a vulnerability** option if it is enabled. Otherwise contact the maintainer through the contact methods on [SenseOfHumor's GitHub profile](https://github.com/SenseOfHumor) and request a private reporting channel before sending details. There is no published response-time or bounty commitment.

Folio processes untrusted documents through a separate Gotenberg container. Keep Node, application dependencies, Docker, and Gotenberg updated. Bind the converter to a private interface, protect any remotely accessible application with authentication, and configure upload limits and timeouts at the reverse proxy. The first version has no built-in authentication, distributed job queue, OCR, or malware scanner. Local-only binding is the default.
