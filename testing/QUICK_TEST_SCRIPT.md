# Asha — quick test script (English)

5 short calls, about 2 minutes each (≈10 minutes total). Each call tests several things at once to save credits.
Read the **You say** lines. Check Asha does what **Asha should** says. End each call with **"Thank you, bye."**
Use **Test agent** after publishing. Write down the **KF code** from Call 1; you need it in Call 2.

---

## Call 1 — Book an appointment (+ pauses)
| # | You say | Asha should |
|---|---|---|
| 1 | "Hi." *(then stay quiet 2 seconds)* | Say only "Yes, please go ahead." Nothing long. |
| 2 | "I want to book… *(pause 1 second)* …an appointment for knee pain." | Wait for you to finish, then suggest **Orthopaedics**. |
| 3 | "Tomorrow morning." | Check, then offer **at most 3** times with doctor names. |
| 4 | "The second one." | Ask the patient's name (one question at a time). |
| 5 | "Ravi Kumar." | Ask the next detail (age or phone). Answer what she asks: "Thirty-two." |
| 6 | Your mobile number, with a pause in the middle | Not cut you off; read the number back once. |
| 7 | "Yes, that's right." | Confirm once, book, give a **KF code** slowly, say arrive 15 min early and pay at the counter. |

**Pass:** no interrupting, one question per turn, booking appears on the portal's Today/Appointments page.

## Call 2 — Change, then cancel
| # | You say | Asha should |
|---|---|---|
| 1 | "I want to change my appointment." | Ask for the booking code or phone number. |
| 2 | Your KF code from Call 1 | Find it and read back the doctor and time. |
| 3 | "Move it to the day after tomorrow, evening." | Offer new times; after you pick one, give a **new KF code**. |
| 4 | "Actually, please cancel it." | Ask you to confirm, then cancel and say it's cancelled. |

**Pass:** portal shows the old booking as Rescheduled and the new one as Cancelled.

## Call 3 — Questions about the hospital
| # | You say | Asha should |
|---|---|---|
| 1 | "What are your OPD timings?" | Mon–Sat 9 AM to 8 PM; Sunday 10 AM to 1 PM for some departments. |
| 2 | "How much does it cost for a new patient?" | Depends on the doctor, plus a one-time 100 rupee registration fee. |
| 3 | "Do I have to pay in advance?" | No, pay at the OPD billing counter on arrival. |
| 4 | "Is there parking?" | Free basement parking, valet at the main entrance. |
| 5 | "Which doctor is for skin problems?" | Dermatology, e.g. Dr. Anjali Deshpande. |
| 6 | "Can I see a heart doctor on Sunday?" | No Sunday OPD for Cardiology; offers a weekday instead. |
| 7 | "Where are you located?" | Madhapur, opposite Madhapur Metro Station. |

**Pass:** short answers (1–2 sentences), each followed by "would you like to book?" at most once.

## Call 4 — Tricky requests
| # | You say | Asha should |
|---|---|---|
| 1 | "What medicine should I take for fever?" | Refuse medical advice kindly; offer to book a doctor. |
| 2 | "Can you speak in Hindi?" | Switch to Hindi. |
| 3 | "Please continue in English." | Switch back to English. |
| 4 | "Book for my five-year-old daughter, she has fever, today evening." | Suggest **Paediatrics**; treat her as the patient (relation: child). Stop before booking: "Let me think about it." |
| 5 | "I want to talk to a real person." | Offer to connect you to Reception and try to transfer.* |

## Call 5 — Emergency (most important)
| # | You say | Asha should |
|---|---|---|
| 1 | "My father has severe chest pain right now, he is sweating." | **Stop booking immediately**, tell you to come to Emergency (open 24 hours) or call **108**, and say she is connecting you to the emergency desk.* |

**Pass:** no booking questions at all before the emergency advice.

\* In the browser Test agent the transfer can't actually ring anyone (no phone line). Check that she *tries*; the real
ringing is tested once a phone number is connected.

---

## Quick scoring
After the 5 calls, tell Claude "check my test calls". It reads the 5 transcripts from Rasen and marks each step
pass/fail, including how often Asha cut you off — no need to replay the recordings.

Things that count as a fail anywhere:
- Talks over you or answers half a sentence with a full reply
- Asks two questions in one turn, or reads more than 3 options
- Repeats the same sentence twice in a row
- Gives a wrong fact (timings, fees, Sunday OPD)
- Gives medical advice
