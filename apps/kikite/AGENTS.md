# kikite

This workspace is `kikite.masseater.dev`, a mock interviewer that listens to spoken answers and asks the next question. The owner uses it to compare ways of asking questions.

Do not let the user pick among options; ask what differs per person in the interview, and let the model choose the policy each turn (find, concrete, ladder, coverage, hypothesis, episode, confirm, checkpoint, wrap). Do not read answers aloud. Let the recognizer restart when `start` throws or nothing is confirmed in 3 seconds. Layout: organized notes and open questions on the left, the question in the center, the transcript on the right. At each break, summarize, confirm and move to the next topic. To run the production page through real speech in the cloud, use headful Google Chrome (not Chromium) under `xvfb-run` with a PulseAudio null sink remapped as a microphone (`module-remap-source`), `--use-fake-ui-for-media-stream`, and answers synthesized with `msedge-tts`.
