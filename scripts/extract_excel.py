import json
import re
from datetime import datetime
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
WORKBOOK_PATH = ROOT / "90-Day_Home_Workout_10K_Plan.xlsx"
OUT_PATH = ROOT / "src" / "data" / "programData.ts"


def slugify(text: str) -> str:
    s = text.lower()
    s = re.sub(r"\([^)]*\)", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


def parse_phase_cell(phase_num: int, raw: str) -> dict:
    text = (raw or "").strip()
    lower = text.lower()
    if lower.startswith("skip"):
        return {
            "phase": phase_num,
            "rawText": text,
            "sets": 0,
            "repsOrHold": "Skip",
            "restSeconds": None,
            "notes": [text],
            "isSkipped": True,
        }

    lines = [line.strip() for line in text.split("\n") if line.strip()]
    first = lines[0] if lines else text
    sets = 3
    reps_or_hold = first
    m_sets = re.match(r"^(\d+)\s*x\s*(.+)$", first, re.IGNORECASE)
    if m_sets:
        sets = int(m_sets.group(1))
        reps_or_hold = m_sets.group(2).strip()

    rest_seconds = None
    notes = []
    for line in lines[1:]:
        m_rest = re.match(r"^(\d+)\s*s\s*rest$", line, re.IGNORECASE)
        if m_rest:
            rest_seconds = int(m_rest.group(1))
        else:
            notes.append(line)

    # Fallback default rest if omitted (e.g., Plank finisher on Monday)
    if rest_seconds is None:
        rest_seconds = {1: 60, 2: 45, 3: 30, 4: 30}[phase_num]

    return {
        "phase": phase_num,
        "rawText": text,
        "sets": sets,
        "repsOrHold": reps_or_hold,
        "restSeconds": rest_seconds,
        "notes": notes,
        "isSkipped": False,
    }


def parse_km_from_session(text: str) -> float | None:
    if not text:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)\s*km", text, re.IGNORECASE)
    if m:
        return float(m.group(1))
    return None


def main():
    wb = openpyxl.load_workbook(WORKBOOK_PATH, data_only=True)

    # 0. Overview
    ws0 = wb["0. Overview"]
    title = str(ws0["B2"].value).strip()
    subtitle = str(ws0["B3"].value).strip()

    profile_map = {}
    for r in range(6, 13):
        k = str(ws0.cell(r, 2).value).strip()
        v = str(ws0.cell(r, 3).value).strip()
        profile_map[k] = v

    start_val = ws0["C41"].value
    if isinstance(start_val, datetime):
        default_start_date = start_val.strftime("%Y-%m-%d")
    else:
        default_start_date = str(start_val)[:10]

    # 9. Dashboard Goal Tracker (rows 16..21)
    ws9 = wb["9. Dashboard"]
    dashboard_goals = []
    for r in range(16, 22):
        dashboard_goals.append({
            "dashboardLabel": str(ws9.cell(r, 2).value).strip(),
            "dashboardTarget": str(ws9.cell(r, 3).value).strip(),
            "dashboardHowToCheck": str(ws9.cell(r, 4).value).strip(),
        })

    goals = []
    for idx, r in enumerate(range(15, 21)):
        goal_title = str(ws0.cell(r, 2).value).strip()
        addressed = str(ws0.cell(r, 3).value).strip()
        dg = dashboard_goals[idx]
        goals.append({
            "id": slugify(goal_title),
            "goal": goal_title,
            "addressedIn": addressed,
            "dashboardLabel": dg["dashboardLabel"],
            "dashboardTarget": dg["dashboardTarget"],
            "dashboardHowToCheck": dg["dashboardHowToCheck"],
        })

    bengaluru_context = {
        "title": str(ws0["B22"].value).strip(),
        "description": str(ws0["B23"].value).strip(),
    }

    workbook_org = []
    for r in range(30, 39):
        workbook_org.append({
            "sheetName": str(ws0.cell(r, 2).value).strip(),
            "description": str(ws0.cell(r, 3).value).strip(),
        })

    general_rules = []
    for r in range(44, 52):
        val = str(ws0.cell(r, 2).value).strip()
        val = re.sub(r"^[•\-\s]+", "", val)
        general_rules.append(val)

    # 1. Program Calendar lookup K2:M8
    ws1 = wb["1. Program Calendar"]
    category_map = {
        "Monday": "strength-full",
        "Tuesday": "running-intervals",
        "Wednesday": "strength-upper",
        "Thursday": "running-tempo",
        "Friday": "strength-lower",
        "Saturday": "running-long",
        "Sunday": "rest",
    }
    weekday_lookup = {}
    for r in range(2, 9):
        wd = str(ws1.cell(r, 11).value).strip()
        wt = str(ws1.cell(r, 12).value).strip()
        ref = str(ws1.cell(r, 13).value).strip()
        weekday_lookup[wd] = {
            "weekday": wd,
            "workoutType": wt,
            "referenceSheet": ref,
            "category": category_map[wd],
        }

    # 2. Weekly Split
    ws2 = wb["2. Weekly Split"]
    weekly_split = []
    for r in range(5, 12):
        day = str(ws2.cell(r, 2).value).strip()
        weekly_split.append({
            "day": day,
            "focus": str(ws2.cell(r, 3).value).strip(),
            "morningOption": str(ws2.cell(r, 4).value).strip(),
            "eveningOption": str(ws2.cell(r, 5).value).strip(),
            "duration": str(ws2.cell(r, 6).value).strip(),
            "category": category_map[day],
        })
    core_finisher_note = str(ws2["B13"].value).strip()

    # 5. Exercise Library (rows 5..31 -> 27 entries)
    ws5 = wb["5. Exercise Library"]
    exercise_library = []
    core_names = {"plank", "mountain climbers", "bicycle crunch", "leg raises", "russian twist", "dead bug", "hollow body hold"}
    for r in range(5, 32):
        name = str(ws5.cell(r, 2).value).strip()
        muscles = str(ws5.cell(r, 3).value).strip()
        equip = str(ws5.cell(r, 4).value).strip()
        cue = str(ws5.cell(r, 5).value).strip()
        mistake = str(ws5.cell(r, 6).value).strip()
        ex_id = slugify(name)
        if "warm-up" in name.lower():
            cat = "warmup"
            ex_id = "warm-up-routine"
        elif "cool-down" in name.lower():
            cat = "cooldown"
            ex_id = "cool-down-stretch"
        elif any(cn in name.lower() for cn in core_names):
            cat = "core"
        else:
            cat = "strength"

        exercise_library.append({
            "id": ex_id,
            "name": name,
            "musclesWorked": muscles,
            "equipment": equip,
            "formCue": cue,
            "commonMistake": mistake,
            "category": cat,
        })

    # Map strength template names to Exercise Library IDs explicitly
    def resolve_library_id(ex_name: str) -> str:
        low = ex_name.lower()
        if "goblet squat" in low:
            return "dumbbell-goblet-squat"
        if "pike push-up" in low:
            return "pike-push-up"
        if "push-up" in low:
            return "push-up"
        if "bent-over row" in low:
            return "dumbbell-alternating-bent-over-row"
        if "reverse lunge" in low:
            return "reverse-lunge"
        if "shoulder press" in low:
            return "dumbbell-shoulder-press"
        if "plank" in low:
            return "plank"
        if "mountain climbers" in low:
            return "mountain-climbers"
        if "floor press" in low:
            return "dumbbell-floor-press"
        if "floor flye" in low:
            return "dumbbell-floor-flye"
        if "bicep curl" in low:
            return "dumbbell-alternating-bicep-curl"
        if "tricep dips" in low:
            return "chair-tricep-dips"
        if "superman" in low:
            return "superman-hold-raise"
        if "bicycle crunch" in low:
            return "bicycle-crunch"
        if "bulgarian split squat" in low:
            return "bulgarian-split-squat"
        if "walking lunges" in low:
            return "walking-lunges"
        if "romanian deadlift" in low:
            return "single-leg-romanian-deadlift"
        if "glute bridge" in low:
            return "glute-bridge-hip-thrust"
        if "wall sit" in low:
            return "wall-sit"
        if "calf raise" in low:
            return "standing-calf-raise"
        if "jump squat" in low:
            return "jump-squat"
        if "leg raises" in low:
            return "leg-raises"
        if "russian twist" in low:
            return "russian-twist"
        if "dead bug" in low:
            return "dead-bug"
        if "hollow body hold" in low:
            return "hollow-body-hold"
        raise ValueError(f"Unmapped exercise: {ex_name}")

    # Verify every resolved ID exists in exercise_library
    lib_ids = {item["id"] for item in exercise_library}

    # 3. Strength Templates
    ws3 = wb["3. Strength Templates"]

    def extract_strength_block(start_row: int, end_row: int, group: str, day_label: str) -> list:
        items = []
        for r in range(start_row, end_row + 1):
            ex_name = str(ws3.cell(r, 2).value).strip()
            target = str(ws3.cell(r, 3).value).strip()
            p1 = parse_phase_cell(1, str(ws3.cell(r, 4).value))
            p2 = parse_phase_cell(2, str(ws3.cell(r, 5).value))
            p3 = parse_phase_cell(3, str(ws3.cell(r, 6).value))
            p4 = parse_phase_cell(4, str(ws3.cell(r, 7).value))
            prog = str(ws3.cell(r, 8).value).strip()
            lib_id = resolve_library_id(ex_name)
            assert lib_id in lib_ids, f"Missing library id {lib_id}"
            items.append({
                "id": f"{group}-{slugify(ex_name)}",
                "group": group,
                "dayLabel": day_label,
                "name": ex_name,
                "targetArea": target,
                "progressionTechnique": prog,
                "isFinisher": "(finisher)" in ex_name.lower() or group == "core-bank",
                "libraryExerciseId": lib_id,
                "phases": {
                    1: p1,
                    2: p2,
                    3: p3,
                    4: p4,
                },
            })
        return items

    strength_monday = extract_strength_block(7, 13, "monday", "Monday — Full-Body Strength")
    strength_wednesday = extract_strength_block(17, 24, "wednesday", "Wednesday — Upper Body (Chest-Shaping Focus)")
    strength_friday = extract_strength_block(28, 35, "friday", "Friday — Lower Body (Leg-Strength Focus)")
    core_bank = extract_strength_block(39, 42, "core-bank", "Core Exercise Bank")

    # 4. Running Plan
    ws4 = wb["4. Running Plan"]
    running_plan = []
    for r in range(6, 20):
        week_num = int(ws4.cell(r, 2).value)
        phase_label = str(ws4.cell(r, 3).value).strip()
        tue = str(ws4.cell(r, 4).value).strip()
        thu = str(ws4.cell(r, 5).value).strip()
        sat = str(ws4.cell(r, 6).value).strip()
        wt_text = str(ws4.cell(r, 7).value).strip()
        wt_km = float(re.search(r"(\d+(?:\.\d+)?)", wt_text).group(1))
        phase_num = 1 if week_num <= 3 else 2 if week_num <= 6 else 3 if week_num <= 10 else 4
        sat_km = 10.0 if week_num == 14 else parse_km_from_session(sat)
        running_plan.append({
            "week": week_num,
            "phase": phase_num,
            "phaseLabel": phase_label,
            "tuesdayIntervals": tue,
            "thursdayTempo": thu,
            "saturdayLongRun": sat,
            "weeklyTargetText": wt_text,
            "weeklyTargetKm": wt_km,
            "tuesdayApproxKm": parse_km_from_session(tue),
            "thursdayApproxKm": parse_km_from_session(thu),
            "saturdayTargetKm": sat_km,
            "isTaperWeek": "taper" in phase_label.lower(),
            "isGoalWeek": "goal week" in phase_label.lower(),
        })

    spot_hiit = {
        "title": str(ws4["B21"].value).strip(),
        "description": str(ws4["B22"].value).strip(),
        "workSeconds": 40,
        "restSeconds": 20,
        "rounds": 10,
        "cooldownSeconds": 120,
        "maxPerWeek": 1,
    }

    running_tips = []
    for r in range(28, 33):
        tip = str(ws4.cell(r, 2).value).strip()
        tip = re.sub(r"^[•\-\s]+", "", tip)
        running_tips.append(tip)

    # 8. Measurements
    ws8 = wb["8. Measurements"]
    checkpoints = []
    for idx, r in enumerate(range(6, 14)):
        label = str(ws8.cell(r, 2).value).strip()
        m_day = re.search(r"Day\s+(\d+)", label)
        day_offset = int(m_day.group(1)) if m_day else idx * 14
        checkpoints.append({
            "id": f"day-{day_offset}",
            "checkpointNumber": idx + 1,
            "label": label,
            "dayOffset": day_offset,
        })

    how_to_measure = []
    for r in range(17, 23):
        raw_line = re.sub(r"^[•\-\s]+", "", str(ws8.cell(r, 2).value).strip())
        area, instr = raw_line.split(":", 1)
        how_to_measure.append({
            "area": area.strip(),
            "instruction": instr.strip(),
        })

    program_data = {
        "profile": {
            "title": title,
            "subtitle": subtitle,
            "ageGender": profile_map["Age / Gender"],
            "location": profile_map["Location"],
            "startingWeightLabel": profile_map["Starting Weight"],
            "startingWeightKg": 87,
            "targetWeightKg": 78,
            "dailyWaterGoalL": 3.0,
            "sleepGoalHrs": 7.5,
            "occupationWindow": profile_map["Occupation Window"],
            "equipment": profile_map["Equipment"],
            "environment": profile_map["Environment"],
            "preferredTime": profile_map["Preferred Time"],
            "defaultStartDate": default_start_date,
        },
        "goals": goals,
        "bengaluruContext": bengaluru_context,
        "workbookOrganization": workbook_org,
        "generalRules": general_rules,
        "weekdayLookup": weekday_lookup,
        "weeklySplit": weekly_split,
        "coreFinisherNote": core_finisher_note,
        "strengthTemplates": {
            "monday": strength_monday,
            "wednesday": strength_wednesday,
            "friday": strength_friday,
            "coreBank": core_bank,
        },
        "runningPlan": running_plan,
        "spotRunningHiit": spot_hiit,
        "runningSafetyTips": running_tips,
        "exerciseLibrary": exercise_library,
        "measurementCheckpoints": checkpoints,
        "howToMeasure": how_to_measure,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    ts_content = (
        "// AUTO-GENERATED BY scripts/extract_excel.py FROM 90-Day_Home_Workout_10K_Plan.xlsx\n"
        "// Do not manually truncate or edit extracted workbook records without re-running the extractor.\n\n"
        "import type { ProgramData } from '../types/program';\n\n"
        f"export const PROGRAM_DATA: ProgramData = {json.dumps(program_data, indent=2, ensure_ascii=False)};\n"
    )
    OUT_PATH.write_text(ts_content, encoding="utf-8")

    print(f"Generated {OUT_PATH}")
    print(f"  Goals: {len(goals)}")
    print(f"  General Rules: {len(general_rules)}")
    print(f"  Weekly Split rows: {len(weekly_split)}")
    print(f"  Strength Monday: {len(strength_monday)}, Wed: {len(strength_wednesday)}, Fri: {len(strength_friday)}, Core Bank: {len(core_bank)}")
    print(f"  Running Weeks: {len(running_plan)}")
    print(f"  Running Safety Tips: {len(running_tips)}")
    print(f"  Exercise Library items: {len(exercise_library)}")
    print(f"  Measurement Checkpoints: {len(checkpoints)}")
    print(f"  How-to-Measure items: {len(how_to_measure)}")


if __name__ == "__main__":
    main()
