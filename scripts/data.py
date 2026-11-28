"""Master data for the fictional Kifi Multispeciality Hospital, Hyderabad.
Single source of truth: the workbook, the SQL seed and the knowledge base are all generated from this file.
"""

HOSPITAL = {
    "name": "Kifi Multispeciality Hospital",
    "short_name": "Kifi Hospital",
    "type": "300-bed multispeciality hospital (fictional, for demo)",
    "address": "Plot 21, Hitech City Main Road, Madhapur, Hyderabad, Telangana 500081",
    "landmark": "Opposite Madhapur Metro Station, 2 minutes from Hitech City",
    "reception_phone": "+91 40 0000 1100 (demo number)",
    "emergency_phone": "+91 40 0000 1108 (demo number, 24x7)",
    "ambulance_phone": "+91 40 0000 1102 (demo number, 24x7)",
    "national_emergency": "112 / 108 (ambulance)",
    "email": "care@kifihospital.example",
    "website": "kifihospital.example",
    "beds": 300,
    "icu_beds": 40,
    "opd_hours_weekday": "Monday to Saturday, 9:00 AM to 8:00 PM",
    "opd_hours_sunday": "Sunday, 10:00 AM to 1:00 PM (General Medicine, Paediatrics, Orthopaedics, Dental and Gynaecology only)",
    "opd_lunch": "Most doctors take a break from 1:00 PM to 2:00 PM",
    "emergency_hours": "24x7, all days including holidays",
    "pharmacy_hours": "24x7",
    "lab_hours": "Monday to Saturday 7:00 AM to 9:00 PM; Sunday 7:00 AM to 1:00 PM; emergency samples 24x7",
    "radiology_hours": "OPD scans 8:00 AM to 8:00 PM; emergency scans 24x7",
    "visiting_hours": "11:00 AM to 1:00 PM and 5:00 PM to 7:00 PM, one attendant pass per patient",
    "registration_fee": 100,
    "followup_rule": "Follow-up with the same doctor within 10 days of a paid consultation is free",
    "payment_modes": "Cash, UPI, debit and credit cards. Consultation is paid at the OPD billing counter on arrival.",
    "insurance": "Cashless for in-patient admissions with major insurers and TPAs; OPD consultations are paid by the patient and can be claimed later if the policy covers OPD",
    "parking": "Free basement parking for patients; valet at the main entrance",
    "languages_staff": "English, Hindi, Telugu and Urdu",
}

FACILITIES = [
    ("Emergency & Trauma", "24x7 emergency with trauma bay, triage and ambulance service", "Ground floor"),
    ("ICU", "40 ICU beds: medical, surgical, cardiac (CCU) and neonatal (NICU)", "3rd floor"),
    ("Cath Lab", "Angiography and angioplasty, 24x7 for heart attacks", "2nd floor"),
    ("Operation Theatres", "8 modular operation theatres", "4th floor"),
    ("Dialysis Unit", "12-bed dialysis unit, Monday to Saturday", "2nd floor"),
    ("Laboratory", "Blood tests, urine tests, cultures; home sample collection on request", "Ground floor"),
    ("Radiology", "X-ray, ultrasound, CT, MRI, mammography", "Lower ground floor"),
    ("Pharmacy", "24x7 in-house pharmacy", "Ground floor"),
    ("Health Check-ups", "Preventive packages; book through reception (not through the voice agent)", "1st floor"),
    ("Physiotherapy & Rehab", "Physiotherapy, sports injury rehab, post-surgery rehab", "1st floor"),
    ("Maternity", "Labour rooms, birthing suites and NICU", "5th floor"),
    ("Cafeteria", "Vegetarian and non-vegetarian food, 7:00 AM to 10:00 PM", "Ground floor"),
]

# code, name, Hindi name, floor, slot minutes, sunday OPD, description, common services
DEPARTMENTS = [
    ("GEN", "General Medicine", "जनरल मेडिसिन", "1st floor, Block A", 15, True,
     "First point of contact for fever, infections, BP, diabetes and unclear problems",
     "Fever and infections, BP and diabetes care, general check-up, referral to specialists"),
    ("CAR", "Cardiology", "हृदय रोग (कार्डियोलॉजी)", "2nd floor, Block A", 15, False,
     "Heart and blood vessel problems",
     "ECG, echo, TMT, angiography, heart failure clinic, BP clinic"),
    ("ORT", "Orthopaedics", "हड्डी रोग (ऑर्थोपेडिक्स)", "1st floor, Block B", 15, True,
     "Bones, joints, spine, fractures and sports injuries",
     "Fracture care, knee and hip replacement, spine, sports injuries, arthroscopy"),
    ("NEU", "Neurology", "न्यूरोलॉजी (दिमाग और नसें)", "2nd floor, Block B", 15, False,
     "Brain, nerves, headaches, seizures, stroke follow-up",
     "Headache and migraine clinic, epilepsy, stroke follow-up, nerve conduction tests, EEG"),
    ("GAS", "Gastroenterology", "पेट रोग (गैस्ट्रोएंटेरोलॉजी)", "2nd floor, Block C", 15, False,
     "Stomach, liver, intestine and digestion problems",
     "Acidity, liver disease, endoscopy, colonoscopy, jaundice"),
    ("PUL", "Pulmonology", "फेफड़े रोग (पल्मोनोलॉजी)", "2nd floor, Block C", 15, False,
     "Lungs, breathing, asthma, long cough",
     "Asthma and COPD, long-standing cough, lung function test, sleep apnoea, TB"),
    ("NEP", "Nephrology", "किडनी रोग (नेफ्रोलॉजी)", "2nd floor, Block D", 15, False,
     "Kidney disease and dialysis",
     "Kidney function problems, dialysis, kidney transplant follow-up"),
    ("URO", "Urology", "मूत्र रोग (यूरोलॉजी)", "1st floor, Block D", 15, False,
     "Urine, kidney stones, prostate",
     "Kidney stones, prostate problems, urine infections, male reproductive health"),
    ("ENT", "ENT", "नाक-कान-गला (ईएनटी)", "1st floor, Block C", 15, False,
     "Ear, nose and throat",
     "Ear pain and hearing, sinus, tonsils, voice problems, vertigo, audiometry"),
    ("OPH", "Ophthalmology (Eye)", "आंखों का विभाग", "Ground floor, Block D", 15, False,
     "Eyes and vision",
     "Eye check-up, glasses power, cataract, glaucoma, retina, children's eyes"),
    ("DEN", "Dental", "दंत चिकित्सा (डेंटल)", "Ground floor, Block C", 20, True,
     "Teeth and gums",
     "Tooth pain, fillings, root canal, cleaning, braces, extraction, dentures"),
    ("DER", "Dermatology", "त्वचा रोग (डर्मेटोलॉजी)", "1st floor, Block C", 15, False,
     "Skin, hair and nails",
     "Acne, rashes, allergy, hair fall, fungal infections, skin procedures"),
    ("PED", "Paediatrics", "बच्चों का विभाग (पीडियाट्रिक्स)", "Ground floor, Block B", 15, True,
     "Children up to 16 years",
     "Child fever and infections, vaccination, growth check, newborn care"),
    ("OBG", "Obstetrics & Gynaecology", "स्त्री रोग और प्रसूति", "5th floor, Block A", 15, True,
     "Women's health and pregnancy",
     "Pregnancy care, periods problems, PCOS, fertility, menopause"),
    ("END", "Endocrinology (Diabetes & Thyroid)", "डायबिटीज़ और थायरॉइड", "2nd floor, Block D", 15, False,
     "Diabetes, thyroid and hormone problems",
     "Diabetes, thyroid, obesity, hormone imbalance"),
    ("PSY", "Psychiatry", "मनोचिकित्सा (साइकियाट्री)", "1st floor, Block D", 30, False,
     "Mental health and well-being",
     "Stress, anxiety, depression, sleep problems, addiction support"),
    ("GSU", "General Surgery", "जनरल सर्जरी", "4th floor, Block A", 15, False,
     "Surgical problems of abdomen and body surface",
     "Hernia, piles, gallstones, appendix, lumps, laparoscopic surgery"),
    ("ONC", "Oncology", "कैंसर विभाग (ऑन्कोलॉजी)", "3rd floor, Block D", 20, False,
     "Cancer diagnosis and treatment",
     "Cancer consultation, chemotherapy, second opinion, follow-up"),
    ("PHY", "Physiotherapy & Rehabilitation", "फिजियोथेरेपी", "1st floor, Block B", 30, False,
     "Exercise-based treatment and rehab",
     "Back and neck pain rehab, post-surgery rehab, sports injury rehab"),
    ("RHE", "Rheumatology", "गठिया रोग (रूमेटोलॉजी)", "2nd floor, Block B", 15, False,
     "Arthritis and joint inflammation",
     "Rheumatoid arthritis, gout, lupus, joint swelling and stiffness"),
]

SUPER_SPECIALTY = {"CAR", "NEU", "GAS", "NEP", "URO", "END", "ONC", "RHE"}

QUALIFICATIONS = {
    "GEN": ["MBBS, MD (General Medicine)"],
    "CAR": ["MBBS, MD (Medicine), DM (Cardiology)"],
    "ORT": ["MBBS, MS (Orthopaedics)"],
    "NEU": ["MBBS, MD (Medicine), DM (Neurology)"],
    "GAS": ["MBBS, MD (Medicine), DM (Gastroenterology)"],
    "PUL": ["MBBS, MD (Pulmonary Medicine)"],
    "NEP": ["MBBS, MD (Medicine), DM (Nephrology)"],
    "URO": ["MBBS, MS (General Surgery), MCh (Urology)"],
    "ENT": ["MBBS, MS (ENT)"],
    "OPH": ["MBBS, MS (Ophthalmology)"],
    "DEN": ["BDS, MDS (Conservative Dentistry & Endodontics)", "BDS, MDS (Orthodontics)",
            "BDS, MDS (Oral & Maxillofacial Surgery)", "BDS, MDS (Periodontics)"],
    "DER": ["MBBS, MD (Dermatology)"],
    "PED": ["MBBS, MD (Paediatrics)"],
    "OBG": ["MBBS, MS (Obstetrics & Gynaecology)"],
    "END": ["MBBS, MD (Medicine), DM (Endocrinology)"],
    "PSY": ["MBBS, MD (Psychiatry)"],
    "GSU": ["MBBS, MS (General Surgery)"],
    "ONC": ["MBBS, MD (Medicine), DM (Medical Oncology)"],
    "PHY": ["BPT, MPT (Orthopaedics)", "BPT, MPT (Neurology)"],
    "RHE": ["MBBS, MD (Medicine), DM (Rheumatology)"],
}

INTERESTS = {
    "GEN": ["Diabetes and hypertension", "Infectious diseases", "Elderly care", "Preventive health", "Thyroid and lifestyle diseases"],
    "CAR": ["Interventional cardiology", "Heart failure", "Preventive cardiology", "Heart rhythm problems"],
    "ORT": ["Knee and hip replacement", "Sports injuries and arthroscopy", "Spine", "Trauma and fractures"],
    "NEU": ["Headache and migraine", "Epilepsy", "Stroke and movement disorders"],
    "GAS": ["Liver diseases", "Endoscopy", "Inflammatory bowel disease"],
    "PUL": ["Asthma and COPD", "Sleep medicine"],
    "NEP": ["Dialysis", "Kidney transplant"],
    "URO": ["Kidney stones", "Prostate"],
    "ENT": ["Sinus and nasal endoscopy", "Ear surgery and hearing", "Voice and throat"],
    "OPH": ["Cataract", "Retina", "Children's eyes and squint"],
    "DEN": ["Root canal and fillings", "Braces and aligners", "Wisdom tooth and extractions", "Gum care and cleaning"],
    "DER": ["Acne and pigmentation", "Hair fall", "Skin allergy"],
    "PED": ["Newborn care", "Child vaccination", "Child asthma and allergy", "Adolescent health"],
    "OBG": ["High-risk pregnancy", "PCOS and fertility", "Laparoscopic gynaecology", "Menopause"],
    "END": ["Diabetes", "Thyroid"],
    "PSY": ["Anxiety and depression", "Sleep and stress"],
    "GSU": ["Laparoscopic hernia surgery", "Piles and fistula", "Gallbladder"],
    "ONC": ["Breast cancer", "Lung and GI cancers"],
    "PHY": ["Back and neck pain", "Post-stroke rehab"],
    "RHE": ["Rheumatoid arthritis and lupus"],
}

# name, gender, extra languages (all doctors speak English and Hindi)
DOCTOR_NAMES = {
    "GEN": [("Ramesh Kumar Reddy", "M", ["Telugu"]), ("Ayesha Siddiqui", "F", ["Urdu"]),
            ("Srinivas Rao Gundu", "M", ["Telugu"]), ("Priya Venkatesh", "F", ["Tamil", "Telugu"]),
            ("Arjun Mehta", "M", ["Gujarati"])],
    "CAR": [("Venkat Raghavan", "M", ["Tamil", "Telugu"]), ("Sameer Khan", "M", ["Urdu"]),
            ("Lakshmi Prasanna", "F", ["Telugu"]), ("Rahul Agarwal", "M", [])],
    "ORT": [("Mahesh Chandra Varma", "M", ["Telugu"]), ("Imran Hussain", "M", ["Urdu"]),
            ("Sneha Kulkarni", "F", ["Marathi"]), ("Kiran Babu Naidu", "M", ["Telugu"])],
    "NEU": [("Anand Krishnamurthy", "M", ["Kannada", "Tamil"]), ("Farah Naaz", "F", ["Urdu"]),
            ("Vikram Singh Rathore", "M", [])],
    "GAS": [("Suresh Babu Chowdary", "M", ["Telugu"]), ("Neha Sharma", "F", []),
            ("Abdul Rahman", "M", ["Urdu"])],
    "PUL": [("Prakash Rao Kondapalli", "M", ["Telugu"]), ("Divya Menon", "F", ["Malayalam"])],
    "NEP": [("Raghunath Iyer", "M", ["Tamil"]), ("Swathi Reddy", "F", ["Telugu"])],
    "URO": [("Naveen Kumar Goud", "M", ["Telugu"]), ("Harsh Vardhan Jain", "M", [])],
    "ENT": [("Madhavi Latha", "F", ["Telugu"]), ("Syed Asif Ali", "M", ["Urdu", "Telugu"]),
            ("Rohit Bansal", "M", ["Punjabi"])],
    "OPH": [("Padmaja Rani", "F", ["Telugu"]), ("Sanjay Gupta", "M", []), ("Zoya Fatima", "F", ["Urdu"])],
    "DEN": [("Kavya Srinivasan", "F", ["Tamil"]), ("Tarun Malhotra", "M", ["Punjabi"]),
            ("Mohammed Faizan", "M", ["Urdu", "Telugu"]), ("Bhavana Rao", "F", ["Telugu"])],
    "DER": [("Anjali Deshpande", "F", ["Marathi"]), ("Nikhil Reddy Patlolla", "M", ["Telugu"]),
            ("Sana Mirza", "F", ["Urdu"])],
    "PED": [("Hari Krishna Yadav", "M", ["Telugu"]), ("Meera Nair", "F", ["Malayalam"]),
            ("Aditya Joshi", "M", ["Marathi"]), ("Rukhsar Begum", "F", ["Urdu", "Telugu"])],
    "OBG": [("Sujatha Rani Kommineni", "F", ["Telugu"]), ("Pooja Saxena", "F", []),
            ("Nasreen Akhtar", "F", ["Urdu"]), ("Shalini Reddy", "F", ["Telugu"])],
    "END": [("Rajesh Pillai", "M", ["Malayalam"]), ("Tanvi Shah", "F", ["Gujarati"])],
    "PSY": [("Vivekananda Murthy", "M", ["Telugu", "Kannada"]), ("Ritu Kapoor", "F", ["Punjabi"])],
    "GSU": [("Chandrasekhar Rao Polavarapu", "M", ["Telugu"]), ("Feroz Ahmed", "M", ["Urdu"]),
            ("Deepak Choudhary", "M", [])],
    "ONC": [("Gayathri Subramanian", "F", ["Tamil"]), ("Amit Trivedi", "M", ["Gujarati"])],
    "PHY": [("Sravan Kumar Bandi", "M", ["Telugu"]), ("Fatima Zehra", "F", ["Urdu"])],
    "RHE": [("Usha Rani Bhaskar", "F", ["Telugu"])],
}

DESIGNATIONS = ["Senior Consultant & Head of Department", "Senior Consultant", "Consultant", "Associate Consultant", "Consultant"]
EXPERIENCE = {"Senior Consultant & Head of Department": [26, 24, 22, 28, 25], "Senior Consultant": [18, 16, 15, 20, 14],
              "Consultant": [11, 9, 12, 8, 10], "Associate Consultant": [6, 5, 7, 4, 6]}

# Weekly patterns. weekday: 0=Sunday ... 6=Saturday
MON_SAT = [1, 2, 3, 4, 5, 6]
MWF = [1, 3, 5]
TTS = [2, 4, 6]
PATTERNS = [
    # 0: HOD — mornings and early afternoon, Mon-Sat
    [(d, "09:00", "13:00") for d in MON_SAT] + [(d, "14:00", "16:00") for d in MON_SAT],
    # 1: MWF morning + evening, TTS afternoon
    [(d, "09:00", "13:00") for d in MWF] + [(d, "17:00", "20:00") for d in MWF] + [(d, "14:00", "17:00") for d in TTS],
    # 2: TTS morning + evening, MWF afternoon
    [(d, "09:00", "13:00") for d in TTS] + [(d, "17:00", "20:00") for d in TTS] + [(d, "14:00", "17:00") for d in MWF],
    # 3: evening OPD Mon-Sat
    [(d, "17:00", "20:00") for d in MON_SAT],
    # 4: mornings Mon-Sat
    [(d, "09:00", "13:00") for d in MON_SAT],
]
SUNDAY_BLOCK = (0, "10:00", "13:00")


def fee_for(dept, designation):
    if dept == "DEN":
        return {"Senior Consultant & Head of Department": 800, "Senior Consultant": 700, "Consultant": 600, "Associate Consultant": 500}[designation]
    if dept == "PHY":
        return {"Senior Consultant & Head of Department": 700, "Senior Consultant": 600, "Consultant": 600, "Associate Consultant": 500}[designation]
    if dept == "PSY":
        return {"Senior Consultant & Head of Department": 1500, "Senior Consultant": 1200, "Consultant": 1000, "Associate Consultant": 800}[designation]
    if dept in SUPER_SPECIALTY:
        return {"Senior Consultant & Head of Department": 1500, "Senior Consultant": 1200, "Consultant": 1000, "Associate Consultant": 800}[designation]
    return {"Senior Consultant & Head of Department": 1200, "Senior Consultant": 1000, "Consultant": 800, "Associate Consultant": 600}[designation]


def build_doctors():
    doctors, schedules = [], []
    n = 0
    dept_floor = {d[0]: d[3] for d in DEPARTMENTS}
    dept_slot = {d[0]: d[4] for d in DEPARTMENTS}
    dept_sunday = {d[0]: d[5] for d in DEPARTMENTS}
    for dept, names in DOCTOR_NAMES.items():
        for i, (name, gender, langs) in enumerate(names):
            n += 1
            code = f"DOC{n:03d}"
            designation = DESIGNATIONS[i]
            if dept == "PHY":
                title_name = name
                designation_out = {"Senior Consultant & Head of Department": "Chief Physiotherapist", "Senior Consultant": "Senior Physiotherapist"}[designation]
            else:
                title_name = f"Dr. {name}"
                designation_out = designation
            quals = QUALIFICATIONS[dept]
            block = dept_floor[dept].split("Block ")[-1] if "Block" in dept_floor[dept] else "A"
            floor_no = {"Ground": 0, "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, "5th": 5}[dept_floor[dept].split(" ")[0]]
            doctors.append({
                "code": code,
                "full_name": title_name,
                "gender": gender,
                "department_code": dept,
                "designation": designation_out,
                "qualification": quals[i % len(quals)],
                "experience_years": EXPERIENCE[designation][n % 5],
                "languages": ["English", "Hindi"] + langs,
                "consultation_fee": fee_for(dept, designation),
                "slot_minutes": dept_slot[dept],
                "special_interests": INTERESTS[dept][i % len(INTERESTS[dept])],
                "room": f"{block}-{floor_no}{i + 1:02d}",
            })
            pattern = PATTERNS[i if i < len(PATTERNS) else 4]
            # Small departments: make sure two-doctor departments also cover evenings
            if len(names) == 1:
                pattern = PATTERNS[1]
            for wd, s, e in pattern:
                schedules.append({"doctor_code": code, "weekday": wd, "start_time": s, "end_time": e})
            if dept_sunday[dept] and i == 1:
                wd, s, e = SUNDAY_BLOCK
                schedules.append({"doctor_code": code, "weekday": wd, "start_time": s, "end_time": e})
    return doctors, schedules


DOCTORS, SCHEDULES = build_doctors()

LEAVES = [
    ("DOC007", "2026-11-23", "2026-11-25", "Conference"),
    ("DOC010", "2026-11-28", "2026-11-28", "Personal leave"),
    ("DOC041", "2026-12-01", "2026-12-05", "Annual leave"),
    ("DOC029", "2026-12-14", "2026-12-19", "Annual leave"),
    ("DOC003", "2026-12-24", "2026-12-26", "Personal leave"),
]

HOLIDAYS = [
    ("2026-12-25", "Christmas"),
    ("2027-01-14", "Makar Sankranti"),
    ("2027-01-26", "Republic Day"),
]

# symptom (English), how callers may say it in Hindi/Hinglish, department, red flag?, guidance
SYMPTOMS = [
    ("Fever, body ache, weakness", "bukhar, badan dard, kamzori, बुखार, बदन दर्द", "GEN", False, "Adults: General Medicine. Children under 16: Paediatrics."),
    ("Cold, cough for a few days", "sardi, khansi, zukaam, सर्दी, खांसी", "GEN", False, "Cough for more than 3 weeks or with breathlessness: Pulmonology."),
    ("Cough for more than 3 weeks, wheezing, asthma", "purani khansi, saans mein seeti, asthma, दमा", "PUL", False, "If struggling to breathe right now: emergency."),
    ("High BP, diabetes check-up (general)", "BP high, sugar, शुगर, बीपी", "GEN", False, "Long-standing or uncontrolled diabetes or thyroid: Endocrinology."),
    ("Uncontrolled diabetes, thyroid problem, weight gain due to hormones", "sugar control nahi, thyroid, थायरॉइड", "END", False, ""),
    ("Chest discomfort on walking, palpitations, known heart patient", "chalne par seene mein bharipan, dhadkan tez, दिल की धड़कन", "CAR", False, "Chest pain right now, sweating or pain spreading to arm/jaw: EMERGENCY."),
    ("Swelling in legs with breathlessness (not sudden)", "pairon mein sujan, saans phoolna", "CAR", False, "Sudden or severe breathlessness: emergency."),
    ("Joint pain, knee pain, back pain, neck pain", "ghutno mein dard, kamar dard, gardan dard, घुटनों में दर्द, कमर दर्द", "ORT", False, "Back pain with leg weakness or loss of bladder control: emergency."),
    ("Fracture or injury follow-up (not fresh)", "haddi tooti thi, plaster, चोट", "ORT", False, "Fresh injury, deformity or heavy bleeding: emergency."),
    ("Sports injury, ligament or shoulder pain", "khelte waqt chot, kandhe mein dard", "ORT", False, ""),
    ("Joint swelling and morning stiffness in many joints, gout", "jodo mein sujan, subah akdan, gathiya, गठिया", "RHE", False, ""),
    ("Repeated headache, migraine", "sir dard, aadhasisi, सिर दर्द, माइग्रेन", "NEU", False, "Sudden worst-ever headache: emergency."),
    ("Fits/seizures history, numbness, tingling, memory problems", "mirgi, daure, haath pair sunn, bhoolna", "NEU", False, "Seizure happening now or first-ever seizure: emergency."),
    ("Dizziness, spinning sensation (vertigo)", "chakkar aana, sir ghoomna, चक्कर", "ENT", False, "With slurred speech, face droop or weakness: EMERGENCY (stroke signs)."),
    ("Acidity, gas, indigestion, stomach pain (mild, recurring)", "acidity, gas, pet dard, jalan, एसिडिटी, पेट दर्द", "GAS", False, "Severe sudden stomach pain or vomiting blood: emergency."),
    ("Jaundice, liver problem, fatty liver", "peeliya, liver, पीलिया", "GAS", False, ""),
    ("Constipation, loose motions for many days", "kabz, dast, कब्ज़, दस्त", "GAS", False, "With dehydration or blood: emergency."),
    ("Piles, fissure, hernia, lump on body", "bawaseer, hernia, gaanth, बवासीर, गांठ", "GSU", False, ""),
    ("Gallstones, appendix (not acute)", "pitte ki pathri, पित्त की पथरी", "GSU", False, "Severe right-side belly pain with fever: emergency."),
    ("Burning urine, frequent urination, kidney stone, prostate", "peshab mein jalan, baar baar peshab, pathri, पेशाब में जलन", "URO", False, "Unable to pass urine at all: emergency."),
    ("Kidney function problem, dialysis, swelling of face", "kidney kharab, creatinine high, dialysis", "NEP", False, ""),
    ("Ear pain, ear discharge, hearing loss", "kaan dard, kaan behna, kam sunai dena, कान दर्द", "ENT", False, ""),
    ("Sinus, blocked nose, nose bleed (stopped), snoring", "naak band, sinus, kharrate", "ENT", False, "Nose bleed not stopping after 20 minutes: emergency."),
    ("Throat pain, tonsils, voice change", "gale mein dard, tonsil, awaaz badalna, गले में दर्द", "ENT", False, ""),
    ("Blurred vision, need glasses, eye check-up", "dhundhla dikhna, chashma, aankh check, धुंधला दिखना", "OPH", False, "Sudden loss of vision: emergency."),
    ("Red eye, itching, watering, cataract", "aankh lal, aankh mein khujli, motiyabind, मोतियाबिंद", "OPH", False, "Chemical in eye or eye injury: emergency."),
    ("Tooth pain, cavity, sensitivity", "daant dard, keeda, thanda lagna, दांत दर्द", "DEN", False, "Facial swelling with fever or difficulty swallowing: emergency."),
    ("Bleeding gums, cleaning, braces, wisdom tooth", "masoodon se khoon, safai, braces, akal daadh", "DEN", False, ""),
    ("Acne, pimples, rashes, itching, fungal infection", "muhase, daane, khujli, daad, मुंहासे, खुजली", "DER", False, "Rash with lip/face swelling or breathing difficulty: emergency."),
    ("Hair fall, dandruff, nail problems", "baal jhadna, rusi, बाल झड़ना", "DER", False, ""),
    ("Child fever, cough, loose motions, not eating", "bachche ko bukhar, bachcha kha nahi raha", "PED", False, "Infant under 3 months with fever, child very drowsy or fits: emergency."),
    ("Child vaccination, growth check, newborn check", "teeka, vaccination, bachche ka weight", "PED", False, ""),
    ("Pregnancy check-up, missed period", "pregnancy, period miss, garbh, गर्भावस्था", "OBG", False, "Pregnant with bleeding, severe pain or reduced baby movement: emergency."),
    ("Irregular or painful periods, PCOS, white discharge", "period irregular, periods mein dard, PCOD", "OBG", False, ""),
    ("Fertility, trying to conceive, menopause", "bachcha nahi ho raha, menopause", "OBG", False, ""),
    ("Stress, anxiety, low mood, sleep problems", "tension, ghabrahat, udaasi, neend nahi aati, घबराहट, नींद", "PSY", False, "Thoughts of self-harm: give emergency number and Tele-MANAS 14416, transfer to a person."),
    ("Addiction (alcohol, smoking) help", "sharab chhodna, cigarette chhodna", "PSY", False, ""),
    ("Cancer diagnosis, chemotherapy, second opinion", "cancer, chemo, कैंसर", "ONC", False, ""),
    ("Unexplained weight loss, lump in breast", "wazan kam ho raha, breast mein gaanth", "GEN", False, "Breast lump: Oncology or General Surgery appointment is also fine; offer GEN if unsure."),
    ("Physiotherapy after surgery, back or neck stiffness exercises", "physio, kasrat, exercise therapy", "PHY", False, "First visit usually needs an Orthopaedics or Neurology referral; book PHY if they already have one."),
    ("Not sure which doctor / many vague symptoms", "samajh nahi aa raha kis doctor ko dikhayein", "GEN", False, "Default to General Medicine; the physician will refer if needed."),
]

RED_FLAGS = [
    ("Chest pain or pressure right now, especially with sweating, breathlessness, or pain spreading to arm, jaw or back",
     "seene mein tez dard, pasina, haath ya jabde tak dard, सीने में दर्द"),
    ("Severe difficulty breathing, lips turning blue, cannot speak full sentences",
     "saans nahi aa rahi, saans bahut phool rahi hai, सांस नहीं आ रही"),
    ("Stroke signs: face drooping, arm or leg weakness on one side, slurred speech, sudden confusion",
     "muh tedha, ek taraf kamzori, bolne mein dikkat, लकवा"),
    ("Unconscious, fainted and not waking properly, or seizure happening now",
     "behosh, hosh nahi aa raha, daura pad raha hai, बेहोश"),
    ("Heavy bleeding that does not stop, vomiting blood, blood in stool in large amounts",
     "khoon ruk nahi raha, khoon ki ulti, खून नहीं रुक रहा"),
    ("Major accident, fall from height, head injury with vomiting or drowsiness, deep wound, burns",
     "accident, sir par chot, jal gaye, दुर्घटना"),
    ("Sudden worst-ever headache or sudden loss of vision",
     "achanak bahut tez sir dard, achanak dikhna band"),
    ("Severe allergic reaction: swelling of face, lips or throat, difficulty breathing after food, sting or medicine",
     "chehra ya gala suj gaya, allergy se saans"),
    ("Poisoning or overdose of medicines or chemicals, snake or animal bite",
     "zehar, dawai zyada kha li, saanp ne kata, ज़हर"),
    ("Pregnant woman with bleeding, severe abdominal pain, fits, or baby not moving",
     "pregnancy mein khoon, bahut dard, bachcha hil nahi raha"),
    ("Infant under 3 months with fever, or a child who is very drowsy, not responding, or has fits",
     "chhote bachche ko bukhar, bachcha sust, jawab nahi de raha"),
    ("Very high fever with stiff neck, confusion or rash that does not fade",
     "tez bukhar aur gardan akadna"),
    ("Severe sudden abdominal pain, especially with vomiting or a rigid belly",
     "achanak pet mein bahut tez dard"),
    ("Unable to pass urine at all with pain",
     "peshab bilkul nahi ho raha"),
    ("Thoughts of suicide or self-harm, or someone in immediate danger",
     "khud ko nuksaan, jeena nahi chahta, आत्महत्या"),
]

FAQS = [
    ("What are the OPD timings?", f"{HOSPITAL['opd_hours_weekday']}. {HOSPITAL['opd_hours_sunday']}. {HOSPITAL['opd_lunch']}."),
    ("Is emergency open 24 hours?", "Yes. Emergency, ambulance, pharmacy and emergency lab and scans run 24x7, including Sundays and holidays."),
    ("Where is the hospital?", f"{HOSPITAL['address']}. Landmark: {HOSPITAL['landmark']}."),
    ("How much is the consultation fee?", "It depends on the doctor, usually between 500 and 1,500 rupees. The agent tells the exact fee for the doctor being booked. New patients also pay a one-time registration fee of 100 rupees."),
    ("Do I have to pay to book?", "No. Booking an appointment is free. The consultation fee is paid at the OPD billing counter when you arrive."),
    ("How do I pay?", HOSPITAL["payment_modes"]),
    ("Is follow-up free?", HOSPITAL["followup_rule"] + ". After 10 days the regular fee applies."),
    ("When should I arrive?", "Please arrive 15 minutes before your appointment time for registration and billing. Bring your booking code."),
    ("What if I am late?", "We hold your slot for 15 minutes after the appointment time. After that the slot is given to waiting patients, but you can still be seen in the walk-in queue, which may take longer."),
    ("How do I cancel or change my appointment?", "Call the same number and say you want to cancel or reschedule. Keep your booking code or registered mobile number ready. Changes are free."),
    ("What should I bring?", "Booking code, any photo ID, previous prescriptions and reports, the list of medicines you take, and your insurance card if you have one."),
    ("Is insurance accepted?", HOSPITAL["insurance"] + "."),
    ("Is there parking?", HOSPITAL["parking"] + "."),
    ("Do you have a pharmacy?", "Yes, a 24x7 in-house pharmacy on the ground floor."),
    ("When can I get blood tests done?", HOSPITAL["lab_hours"] + ". Some tests need fasting for 10 to 12 hours; your doctor or the lab will tell you."),
    ("Do I need to fast before the appointment?", "Not for a normal consultation. Fasting is only needed for some blood tests, and the doctor or lab will advise you."),
    ("Can I book for my child, parent or spouse?", "Yes. Tell us the patient's name and age; the appointment can be on your mobile number."),
    ("Which doctor should a child see?", "Children up to 16 years are seen in Paediatrics. For teeth, eyes or ENT, children can also see those departments."),
    ("Can I choose a male or female doctor?", "Yes. Tell us your preference and we will offer available doctors that match."),
    ("Which languages do doctors speak?", "All doctors speak English and Hindi. Many also speak Telugu, Urdu and other languages; ask if you need a specific one."),
    ("Can I get an online or video consultation?", "Not through this line at the moment. Please call reception for teleconsultation availability."),
    ("Can I book a health check-up package?", "Health check-up packages are booked through reception. I can transfer you."),
    ("Can I book a scan or lab test here?", "Scans and lab tests are booked through reception or after the doctor's advice. I can transfer you."),
    ("What are visiting hours for admitted patients?", HOSPITAL["visiting_hours"] + "."),
    ("How do I get my reports?", "Reports are collected at the report counter on the ground floor or shared on WhatsApp/SMS by the lab when ready."),
    ("Is the hospital open on Sunday?", HOSPITAL["opd_hours_sunday"] + ". Emergency is open 24x7."),
    ("How many appointments can I book?", "Up to 3 upcoming appointments per mobile number, and one per patient per doctor per day."),
    ("Can I talk to a person?", "Yes. I can transfer you to our reception during OPD hours."),
    ("Are you a real person?", "No, I am Kifi Hospital's AI assistant. I can book, change or cancel appointments and answer general questions. For anything else I can connect you to our staff."),
    ("Can you tell me what disease I have?", "I am not able to diagnose or give medical advice. I can help you book the right doctor, and if it sounds urgent I will guide you to our emergency."),
]

BOOKING_POLICY = [
    ("Booking", "Free. Up to 14 days in advance. Same-day booking allowed if the slot is at least 60 minutes away."),
    ("Payment", "Consultation fee and the one-time 100 rupee registration fee (new patients) are paid at the OPD billing counter on arrival. No advance payment."),
    ("Confirmation", "The caller gets a booking code on the call (format KF + 5 digits). Optional email confirmation if the caller gives an email."),
    ("Reminder", "An automated reminder call the day before (4 PM to 7 PM). If the patient says they cannot come, the slot is released and a new time is offered."),
    ("Arrival", "Arrive 15 minutes before the slot for registration and billing."),
    ("Grace period", "The slot is held for 15 minutes after the start time. After that it is marked no-show and the doctor sees waiting patients. A late patient can still join the walk-in queue."),
    ("Cancel / reschedule", "Free, any time before the appointment, by calling the same number or at reception."),
    ("Repeated no-shows", "After 3 no-shows on one mobile number, phone booking is paused for that number; the patient can still walk in, and reception can lift the pause."),
    ("Limits", "Maximum 3 upcoming appointments per mobile number; one appointment per patient per doctor per day."),
    ("Follow-up", "Free follow-up with the same doctor within 10 days of a paid consultation."),
    ("Medical advice", "The voice agent never diagnoses or advises treatment. It suggests a department based on symptoms and sends urgent cases to emergency."),
    ("Privacy", "Appointment details are shared only with the caller who gives the matching booking code and mobile number."),
]
