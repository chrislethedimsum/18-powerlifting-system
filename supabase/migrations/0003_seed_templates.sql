-- 18 Powerlifting - "THE SYSTEM" Coaching Platform
-- Migration 0003: Seed Program Templates for all 3 Classes and their Phases

insert into public.program_templates (class_type, phase_name, title, description, days_per_week, template_days_json)
values
-- ==========================================
-- CLASS 1: FITNESS (RIR-based)
-- Phases: Hypertrophy (W1-5), Deload (W6,12), Higher Volume Hypertrophy (W7-11), Super Pump (W13-16)
-- ==========================================
(
  'FITNESS',
  'Hypertrophy',
  'Fitness Base 4-Day Upper/Lower',
  'Giai đoạn Hypertrophy nền tảng (Tuần 1-5) — sử dụng RIR kiểm soát kỹ thuật và kích thích cơ bắp đồng đều.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Upper Push Focus",
      "exercises": [
        {"order_index": 1, "exercise_name": "Incline Dumbbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Hạ tạ có kiểm soát 2-3 giây, khóa bả vai ổn định."},
        {"order_index": 2, "exercise_name": "Chest-Supported Machine Row", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Kéo khuỷu tay hướng hông, siết lưng giữa 1 giây."},
        {"order_index": 3, "exercise_name": "Seated Dumbbell Shoulder Press", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Không ưỡn lưng dưới quá mức."},
        {"order_index": 4, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Đưa tạ sang ngang theo mặt phẳng xương bả vai."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Lower Quad Focus",
      "exercises": [
        {"order_index": 1, "exercise_name": "Hack Squat / Leg Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Xuống sâu hết biên độ cổ chân không nhấc gót."},
        {"order_index": 2, "exercise_name": "Romanian Deadlift (DB/BB)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Đẩy hông ra sau, giữ cột sống trung lập."},
        {"order_index": 3, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Siết cơ đùi trước ở đỉnh chuyển động."},
        {"order_index": 4, "exercise_name": "Standing Calf Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Dừng 1 giây ở đáy để giãn tối đa gân Achilles."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Upper Pull & Arms",
      "exercises": [
        {"order_index": 1, "exercise_name": "Lat Pulldown (Wide Grip)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Kéo thanh đòn về ngực trên, giữ thân người ổn định."},
        {"order_index": 2, "exercise_name": "Flat Machine Chest Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Đẩy dứt khoát, không khóa khớp khuỷu tay."},
        {"order_index": 3, "exercise_name": "EZ-Bar Bicep Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Cố định khuỷu tay sát thân người."},
        {"order_index": 4, "exercise_name": "Rope Tricep Pushdown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Tách hai đầu dây ở điểm cuối."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Lower Posterior & Delts",
      "exercises": [
        {"order_index": 1, "exercise_name": "Seated Leg Curl", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Khóa chặt đùi vào đệm giữ."},
        {"order_index": 2, "exercise_name": "Bulgarian Split Squat", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Hơi ngả người nhẹ để kích hoạt mông và đùi."},
        {"order_index": 3, "exercise_name": "Cable Face Pull", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "15", "target_intensity": "RIR 1", "coach_cue": "Xoay ngoài vai cuối nhịp kéo."}
      ]
    }
  ]'::jsonb
),
(
  'FITNESS',
  'Deload',
  'Fitness Active Recovery Deload',
  'Tuần giảm tải (Tuần 6 & 12) — giảm 40% volume, giữ kỹ thuật sắc nét ở RIR 3-4.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Upper Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Incline Dumbbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "8", "target_intensity": "RIR 4", "coach_cue": "Giữ tạ nhẹ vừa phải, ưu tiên hồi phục khớp."},
        {"order_index": 2, "exercise_name": "Chest-Supported Machine Row", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "10", "target_intensity": "RIR 4", "coach_cue": "Chuyển động mượt mà, không giật tạ."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Lower Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Hack Squat / Leg Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "8", "target_intensity": "RIR 4", "coach_cue": "Kiểm soát nhịp độ, dừng tập khi còn dư nhiều sức."},
        {"order_index": 2, "exercise_name": "Seated Leg Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 2, "target_reps": "10", "target_intensity": "RIR 4", "coach_cue": "Bơm máu nhẹ nhàng."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Upper Pump Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Lat Pulldown (Wide Grip)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "10", "target_intensity": "RIR 4", "coach_cue": "Thả lỏng hoàn toàn phần cổ vai gáy."},
        {"order_index": 2, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 2, "target_reps": "12", "target_intensity": "RIR 3", "coach_cue": "Tập nhẹ giữ cảm giác cơ."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Lower Mobility Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Romanian Deadlift (DB)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "8", "target_intensity": "RIR 4", "coach_cue": "Giãn nhẹ gân kheo, giữ lưng thẳng."}
      ]
    }
  ]'::jsonb
),
(
  'FITNESS',
  'Higher Volume Hypertrophy',
  'Fitness Higher Volume 4-Day',
  'Giai đoạn tăng tổng Volume (Tuần 7-11) — bổ sung số set cho các nhóm cơ ưu tiên thẩm mỹ.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Upper Push High Volume",
      "exercises": [
        {"order_index": 1, "exercise_name": "Incline Dumbbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "8-10", "target_intensity": "RIR 1-2", "coach_cue": "Đẩy tiến độ tạ hoặc rep so với block trước."},
        {"order_index": 2, "exercise_name": "Pec Deck Fly", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Giãn sâu cơ ngực mỗi rep."},
        {"order_index": 3, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Không nhún cầu vai."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Lower Quad High Volume",
      "exercises": [
        {"order_index": 1, "exercise_name": "Hack Squat / Leg Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "8-12", "target_intensity": "RIR 1-2", "coach_cue": "Kiểm soát đáy, đạp mạnh bằng cả bàn chân."},
        {"order_index": 2, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Siết chặt 1 giây trên đỉnh."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Upper Pull High Volume",
      "exercises": [
        {"order_index": 1, "exercise_name": "Lat Pulldown (Neutral Grip)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Kéo sâu, mở rộng cơ xô."},
        {"order_index": 2, "exercise_name": "Chest-Supported Machine Row", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Giữ ngực tì sát đệm."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Lower Posterior & Arms",
      "exercises": [
        {"order_index": 1, "exercise_name": "Romanian Deadlift (DB/BB)", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Căng gân kheo tối đa."},
        {"order_index": 2, "exercise_name": "Incline DB Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Duỗi thẳng tay ở đáy."}
      ]
    }
  ]'::jsonb
),
(
  'FITNESS',
  'Super Pump',
  'Fitness Super Pump Peak',
  'Giai đoạn Super Pump (Tuần 13-16) — rep cao, cường độ sát ngưỡng RIR 0-1 tối đa độ căng cơ.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Upper Super Pump",
      "exercises": [
        {"order_index": 1, "exercise_name": "Incline Smith Machine Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Tempo 3-1-1, tối đa hóa thời gian dưới áp lực."},
        {"order_index": 2, "exercise_name": "Cable Chest Fly", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "15", "target_intensity": "RIR 0-1", "coach_cue": "Pump tối đa cơ ngực."},
        {"order_index": 3, "exercise_name": "Dumbbell Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "15-20", "target_intensity": "RIR 0-1", "coach_cue": "Giữ nhịp liên tục."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Lower Super Pump",
      "exercises": [
        {"order_index": 1, "exercise_name": "Leg Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Không nghỉ quá lâu ở điểm trên."},
        {"order_index": 2, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "15-20", "target_intensity": "RIR 0-1", "coach_cue": "Pump đốt cháy đùi trước."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Back & Arms Pump",
      "exercises": [
        {"order_index": 1, "exercise_name": "Straight-Arm Pulldown", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Cảm nhận rõ độ căng cơ xô."},
        {"order_index": 2, "exercise_name": "Cable Tricep Overhead Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 0-1", "coach_cue": "Giãn tối đa đầu dài tay sau."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Posterior & Final Pump",
      "exercises": [
        {"order_index": 1, "exercise_name": "Lying Leg Curl", "is_main_quest": true, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Không nhấc hông khỏi ghế."},
        {"order_index": 2, "exercise_name": "Machine Preacher Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 0-1", "coach_cue": "Căng hết cỡ phần tay trước."}
      ]
    }
  ]'::jsonb
),

-- ==========================================
-- CLASS 2: STRENGTH_POWER (RPE & %1RM for S/B/D; RIR/RPE for accessories)
-- Phases: Hypertrophy (W1-5), Deload (W6,11), Strength (W7-10), Power (W12-15), Taper (W16)
-- ==========================================
(
  'STRENGTH_POWER',
  'Hypertrophy',
  'SBD Hypertrophy Foundation 4-Day',
  'Giai đoạn Hypertrophy (Tuần 1-5) — xây dựng nền tảng cơ bắp & volume SBD ở 65-72.5% 1RM.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Competition Squat & Quads",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "6", "target_intensity": "70% 1RM / RPE 7", "coach_cue": "Giữ thân người thẳng, gồng core chặt trước khi hạ hông."},
        {"order_index": 2, "exercise_name": "Paused Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "6", "target_intensity": "67.5% 1RM / RPE 7", "coach_cue": "Dừng rõ 1 giây trên ngực."},
        {"order_index": 3, "exercise_name": "Leg Press", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10", "target_intensity": "RIR 2", "coach_cue": "Bổ trợ sức mạnh đùi trước."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Competition Bench & Back",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "6", "target_intensity": "72.5% 1RM / RPE 7.5", "coach_cue": "Leg drive ổn định, chạm đúng điểm ngực."},
        {"order_index": 2, "exercise_name": "Barbell Pendlay Row", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "8", "target_intensity": "RIR 2", "coach_cue": "Tăng độ dày lưng giữ ổn định bench."},
        {"order_index": 3, "exercise_name": "Tricep Dip / Pushdown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12", "target_intensity": "RIR 2", "coach_cue": "Hỗ trợ pha khóa tay."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Competition Deadlift & Posterior",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "5", "target_intensity": "72.5% 1RM / RPE 7", "coach_cue": "Pull the slack out trước khi nhấc tạ khỏi sàn."},
        {"order_index": 2, "exercise_name": "Romanian Deadlift", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "8", "target_intensity": "RIR 2", "coach_cue": "Tăng sức bền chuỗi cơ sau."},
        {"order_index": 3, "exercise_name": "Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10", "target_intensity": "RIR 2", "coach_cue": "Giữ thanh sát đòn khi deadlift."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Squat Variant & Bench Volume",
      "exercises": [
        {"order_index": 1, "exercise_name": "Tempo Squat (3-1-0)", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "5", "target_intensity": "65% 1RM / RPE 7", "coach_cue": "Kiểm soát vị trí đáy."},
        {"order_index": 2, "exercise_name": "Close-Grip Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "8", "target_intensity": "67.5% 1RM / RPE 7.5", "coach_cue": "Đẩy bùng nổ từ ngực."}
      ]
    }
  ]'::jsonb
),
(
  'STRENGTH_POWER',
  'Deload',
  'SBD Neural Deload',
  'Tuần giảm tải (Tuần 6 & 11) — xả mỏi hệ thần kinh trung ương (CNS) trước block nặng.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Squat & Bench Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "4", "target_intensity": "65% 1RM / RPE 5", "coach_cue": "Tốc độ thanh đòn nhanh, kỹ thuật chuẩn thi đấu."},
        {"order_index": 2, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "5", "target_intensity": "65% 1RM / RPE 5", "coach_cue": "Pause sạch sẽ."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Deadlift Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "3", "target_intensity": "65% 1RM / RPE 5", "coach_cue": "Không để mệt mỏi tích tụ."}
      ]
    }
  ]'::jsonb
),
(
  'STRENGTH_POWER',
  'Strength',
  'SBD Strength Block 4-Day',
  'Giai đoạn Strength (Tuần 7-10) — nâng tải 77.5-85% 1RM, giảm rep 3-5.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Heavy Squat",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "4", "target_intensity": "80% 1RM / RPE 8", "coach_cue": "Độ sâu đạt chuẩn thi đấu, giữ lưng trên cứng."},
        {"order_index": 2, "exercise_name": "Larsen Press", "is_main_quest": false, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "6", "target_intensity": "RPE 7.5", "coach_cue": "Ổn định thân trên khi bench."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Heavy Bench",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "4", "target_intensity": "82.5% 1RM / RPE 8", "coach_cue": "Đợi tín hiệu pause rõ ràng."},
        {"order_index": 2, "exercise_name": "Weighted Pull-Up / Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "8", "target_intensity": "RIR 2", "coach_cue": "Giữ lưng xô khỏe."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Heavy Deadlift",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "3", "target_intensity": "82.5% 1RM / RPE 8", "coach_cue": "Lockout dứt khoát bằng hông."},
        {"order_index": 2, "exercise_name": "Paused Squat", "is_main_quest": false, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "3", "target_intensity": "72.5% 1RM / RPE 7", "coach_cue": "Dừng 2s tại đáy."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Secondary Bench & Accessories",
      "exercises": [
        {"order_index": 1, "exercise_name": "2-Count Paused Bench", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "4", "target_intensity": "75% 1RM / RPE 7.5", "coach_cue": "Không chìm tạ ở đáy."},
        {"order_index": 2, "exercise_name": "Face Pull & Core", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "15", "target_intensity": "RIR 2", "coach_cue": "Bảo vệ khớp vai."}
      ]
    }
  ]'::jsonb
),
(
  'STRENGTH_POWER',
  'Power',
  'SBD Power / Peaking Block',
  'Giai đoạn Power (Tuần 12-15) — single/double nặng ở 87.5-92.5% 1RM, chuẩn bị tối đa hóa lực phát.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Primary Squat Peak",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "2", "target_intensity": "88% 1RM / RPE 8.5", "coach_cue": "Setup giống hệt ngày thi đấu, tự tin phá ngưỡng."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Primary Bench Peak",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "2", "target_intensity": "88% 1RM / RPE 8.5", "coach_cue": "Pause 1 giây đúng luật."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Primary Deadlift Peak",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "2", "target_intensity": "88% 1RM / RPE 8.5", "coach_cue": "Kéo dứt khoát từ sàn."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Speed & Technique",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press (Speed)", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 4, "target_reps": "3", "target_intensity": "72.5% 1RM / RPE 6", "coach_cue": "Tốc độ phát lực tối đa."}
      ]
    }
  ]'::jsonb
),
(
  'STRENGTH_POWER',
  'Taper',
  'Week 16 Competition / Test Day Taper',
  'Tuần Taper (Tuần 16) — mở khóa trạng thái đỉnh cao cho ngày Test PR / SBD Meet.',
  3,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Opener Priming",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "1", "target_intensity": "85% 1RM / RPE 7", "coach_cue": "Mức tạ mở màn, tốc độ nhanh và nhẹ nhàng."},
        {"order_index": 2, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "1", "target_intensity": "85% 1RM / RPE 7", "coach_cue": "Pause chuẩn xác."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Light CNS Activation",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 2, "target_reps": "1", "target_intensity": "75% 1RM / RPE 5", "coach_cue": "Đánh thức thần kinh, không gây mỏi."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: PR / Mock Meet Day",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat (Max Test)", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "1", "target_intensity": "92-102% 1RM / RPE 9.5", "coach_cue": "Opener -> 2nd -> PR Attempt."},
        {"order_index": 2, "exercise_name": "Competition Bench Press (Max Test)", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "1", "target_intensity": "92-102% 1RM / RPE 9.5", "coach_cue": "Bình tĩnh theo chiến thuật."},
        {"order_index": 3, "exercise_name": "Competition Deadlift (Max Test)", "is_main_quest": true, "metric_type": "RPE_PCT", "target_sets": 3, "target_reps": "1", "target_intensity": "92-102% 1RM / RPE 9.5", "coach_cue": "All out cho mức tạ cuối chu kỳ."}
      ]
    }
  ]'::jsonb
),

-- ==========================================
-- CLASS 3: HYBRID (RIR-based)
-- Phases: Base (W1-5 Big 5), Deload (W6,12), Hybrid (W7-11 Big 3 + hypertrophy hỗ trợ Big 3, NO Big3 accessories), Peak (W13-16 9 sets Big 3/week + hypertrophy)
-- ==========================================
(
  'HYBRID',
  'Base',
  'Hybrid Base Big 5 Foundation',
  'Giai đoạn Base (Tuần 1-5) — dùng Big 5 Barbell (Squat, Bench, Deadlift, OHP, Barbell Row) xây cơ nền.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Squat & Barbell Row",
      "exercises": [
        {"order_index": 1, "exercise_name": "Back Squat", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "6-8", "target_intensity": "RIR 2", "coach_cue": "Big 5 nền tảng — kiểm soát nhịp xuống."},
        {"order_index": 2, "exercise_name": "Barbell Bent-Over Row", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Giữ thân 45 độ, kéo sát bụng."},
        {"order_index": 3, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Tăng cơ đùi trước."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Bench Press & Overhead Press",
      "exercises": [
        {"order_index": 1, "exercise_name": "Barbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "6-8", "target_intensity": "RIR 2", "coach_cue": "Big 5 nền tảng — kiểm soát chạm ngực."},
        {"order_index": 2, "exercise_name": "Standing Barbell Overhead Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "6-8", "target_intensity": "RIR 2", "coach_cue": "Gồng mông & core, đẩy thẳng qua đầu."},
        {"order_index": 3, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Mở rộng vai ngang."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Deadlift & Upper Back",
      "exercises": [
        {"order_index": 1, "exercise_name": "Conventional Deadlift", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "5-6", "target_intensity": "RIR 2-3", "coach_cue": "Big 5 nền tảng — giữ lưng phẳng."},
        {"order_index": 2, "exercise_name": "Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 2", "coach_cue": "Xây độ rộng xô."},
        {"order_index": 3, "exercise_name": "Seated Leg Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Hỗ trợ cơ đùi sau."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Big 5 Volume & Arms",
      "exercises": [
        {"order_index": 1, "exercise_name": "Barbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "8-10", "target_intensity": "RIR 2", "coach_cue": "Tích lũy volume thân trên."},
        {"order_index": 2, "exercise_name": "EZ-Bar Bicep Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Kiểm soát nhịp hạ."},
        {"order_index": 3, "exercise_name": "Rope Tricep Pushdown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Khóa tay dứt khoát."}
      ]
    }
  ]'::jsonb
),
(
  'HYBRID',
  'Deload',
  'Hybrid Recovery Deload',
  'Tuần giảm tải Hybrid (Tuần 6 & 12) — giảm volume, giữ cảm giác thanh đòn mượt mà ở RIR 4.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Squat & Upper Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Back Squat", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "5", "target_intensity": "RIR 4", "coach_cue": "Nhẹ nhàng giữ form."},
        {"order_index": 2, "exercise_name": "Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 2, "target_reps": "10", "target_intensity": "RIR 4", "coach_cue": "Thư giãn cột sống."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Bench & Deadlift Deload",
      "exercises": [
        {"order_index": 1, "exercise_name": "Barbell Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "5", "target_intensity": "RIR 4", "coach_cue": "Nhẹ nhàng, không gắng sức."},
        {"order_index": 2, "exercise_name": "Conventional Deadlift", "is_main_quest": true, "metric_type": "RIR", "target_sets": 2, "target_reps": "4", "target_intensity": "RIR 4", "coach_cue": "Giữ tốc độ thanh đòn."}
      ]
    }
  ]'::jsonb
),
(
  'HYBRID',
  'Hybrid',
  'Hybrid Phase: Big 3 + Supportive Hypertrophy',
  'Giai đoạn Hybrid (Tuần 7-11) — dùng Big 3 làm khung, KHÔNG xếp biến thể phụ của Big 3, chỉ xếp bài hypertrophy đúng nhóm cơ hỗ trợ Big 3.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Squat Frame & Quad/Core Hypertrophy",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "5", "target_intensity": "RIR 2", "coach_cue": "Khung chính Big 3 — chắc nhịp từng rep."},
        {"order_index": 2, "exercise_name": "Hack Squat / Leg Press", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Hypertrophy đùi trước hỗ trợ Squat."},
        {"order_index": 3, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Cô lập cơ đùi trước."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Bench Frame & Chest/Delt/Tricep Hypertrophy",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "5", "target_intensity": "RIR 2", "coach_cue": "Khung chính Big 3 — pause ổn định."},
        {"order_index": 2, "exercise_name": "Incline Dumbbell Fly / Press", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Hypertrophy ngực hỗ trợ Bench."},
        {"order_index": 3, "exercise_name": "Cable Overhead Tricep Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Hypertrophy tay sau hỗ trợ lockout."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Deadlift Frame & Back/Hamstring Hypertrophy",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "4-5", "target_intensity": "RIR 2", "coach_cue": "Khung chính Big 3 — kéo chuẩn kỹ thuật."},
        {"order_index": 2, "exercise_name": "Chest-Supported Machine Row", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Dày lưng giữ ổn định thân trên."},
        {"order_index": 3, "exercise_name": "Seated Leg Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Hypertrophy gân kheo hỗ trợ Deadlift."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Upper Physique & Big 3 Support",
      "exercises": [
        {"order_index": 1, "exercise_name": "Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1-2", "coach_cue": "Khóa xô khỏe hỗ trợ cả Bench & Deadlift."},
        {"order_index": 2, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Thẩm mỹ vai ngang."},
        {"order_index": 3, "exercise_name": "Incline DB Bicep Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12", "target_intensity": "RIR 1", "coach_cue": "Bảo vệ gân khuỷu và hình thể tay."}
      ]
    }
  ]'::jsonb
),
(
  'HYBRID',
  'Peak',
  'Hybrid Peak: 9 Big 3 Sets + Physique',
  'Giai đoạn Peak (Tuần 13-16) — tổng 9 set Big 3/tuần (3 Squat, 3 Bench, 3 Deadlift), phần còn lại tập trung hypertrophy & hình thể.',
  4,
  '[
    {
      "day_index": 1,
      "title": "Day 1: Squat (3 Sets) + Quad Physique",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Squat", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "3", "target_intensity": "RIR 1-2", "coach_cue": "3/9 set Big 3 tuần — cường độ cao, kỹ thuật sắc."},
        {"order_index": 2, "exercise_name": "Leg Extension", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Pump tối đa nét cơ đùi trước."}
      ]
    },
    {
      "day_index": 2,
      "title": "Day 2: Bench (3 Sets) + Upper Physique",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Bench Press", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "3", "target_intensity": "RIR 1-2", "coach_cue": "3/9 set Big 3 tuần — kiểm soát lực đẩy."},
        {"order_index": 2, "exercise_name": "Pec Deck Fly", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Pump ngực thẩm mỹ."},
        {"order_index": 3, "exercise_name": "Cable Lateral Raise", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "15", "target_intensity": "RIR 0-1", "coach_cue": "Tạo khung vai rộng."}
      ]
    },
    {
      "day_index": 3,
      "title": "Day 3: Deadlift (3 Sets) + Back Physique",
      "exercises": [
        {"order_index": 1, "exercise_name": "Competition Deadlift", "is_main_quest": true, "metric_type": "RIR", "target_sets": 3, "target_reps": "3", "target_intensity": "RIR 1-2", "coach_cue": "3/9 set Big 3 tuần — kéo bùng nổ."},
        {"order_index": 2, "exercise_name": "Lat Pulldown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "10-12", "target_intensity": "RIR 1", "coach_cue": "Cắt nét cơ xô."},
        {"order_index": 3, "exercise_name": "Seated Leg Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 3, "target_reps": "12-15", "target_intensity": "RIR 1", "coach_cue": "Pump gân kheo."}
      ]
    },
    {
      "day_index": 4,
      "title": "Day 4: Full Aesthetic Arms & Delts",
      "exercises": [
        {"order_index": 1, "exercise_name": "Machine Preacher Curl", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 0-1", "coach_cue": "Pump bắp tay trước."},
        {"order_index": 2, "exercise_name": "Rope Tricep Pushdown", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "12-15", "target_intensity": "RIR 0-1", "coach_cue": "Pump tay sau sắc nét."},
        {"order_index": 3, "exercise_name": "Rear Delt Cable Fly", "is_main_quest": false, "metric_type": "RIR", "target_sets": 4, "target_reps": "15", "target_intensity": "RIR 1", "coach_cue": "Hoàn thiện 3D delts."}
      ]
    }
  ]'::jsonb
)
on conflict (class_type, phase_name, title) do update
set description = excluded.description,
    days_per_week = excluded.days_per_week,
    template_days_json = excluded.template_days_json,
    updated_at = now();
