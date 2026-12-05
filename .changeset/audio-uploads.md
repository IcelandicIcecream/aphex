---
'@aphexcms/cms-core': patch
---

Audio and video uploads work. Files are recognised by their contents, and the recogniser knew no audio and little video, so an MP3, WAV, Ogg, FLAC, AAC, M4A, WebM or QuickTime file was "unknown" and refused, though the allow-list names them. A file refused for its type is now a `400` with the reason, not a `500`.
