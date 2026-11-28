# Voice input and spoken answers: browser notes

LURA uses the browser's built-in Web Speech API. No audio is sent to LURA's backend; the text of the recognised question is.

## Requirements
- **HTTPS or localhost.** Browsers only allow the microphone on secure pages. `http://localhost:5173` and `http://localhost:8080` work; a plain `http://192.168.x.x` address (for example testing from a phone on your Wi-Fi) will NOT. Deploy over HTTPS for phones.
- **Microphone permission.** The first tap on the microphone shows a permission prompt. If blocked, click the lock icon next to the address, allow Microphone, and reload. LURA shows a message when permission is denied.
- **Internet connection.** In Chrome and Edge, speech recognition is performed by an online service.
- **User tap first.** Browsers only speak after the person has interacted with the page; tapping the microphone counts.

## Support (as generally documented; test on your own devices)
| Browser | Voice input | Spoken answers |
|---|---|---|
| Chrome / Edge (desktop, Android) | Yes | Yes |
| Safari (macOS / iOS) | Partial, depends on version and Siri settings | Yes, may need a tap to start |
| Firefox | No | Yes |

When voice input is unavailable LURA says so and the text box works as normal. It never pretends recognition worked.

## Tamil
- Recognition uses `ta-IN`; speech uses a Tamil voice if the device has one. If no Tamil voice is installed, LURA shows a message instead of reading aloud in the wrong voice (Android: Settings → Text-to-speech; Windows: Settings → Time & language → Speech).
- Scheme details (names, eligibility, steps) are stored in English. Without Gemini, a Tamil answer has Tamil labels with English scheme text. With Gemini, the explanation is written in Tamil.
