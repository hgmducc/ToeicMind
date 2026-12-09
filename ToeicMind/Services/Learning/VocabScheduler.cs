using ToeicMind.Models.Learning;

namespace ToeicMind.Services.Learning;

// SM-2 cải biên: 0 Quên, 1 Khó, 2 Nhớ, 3 Dễ
public static class VocabScheduler
{
    public const decimal DefaultEase = 2.5m;
    public const decimal MinEase = 1.3m;
    public const decimal MaxEase = 3.0m;
    public const int MaxIntervalDays = 365;
    public const int MasteredIntervalDays = 21;
    public const int AgainMinutes = 10;
    public const byte EasyChecks = 2;
    public const int CheckGapDays = 1;

    // Từ xếp Dễ: chờ kiểm tra lại, chưa tính lịch SM-2
    public static UserVocabProgress Easy(int userId, int vocabId, DateTime now) =>
        new()
        {
            UserId = userId,
            VocabId = vocabId,
            Status = "LEARNING",
            Repetitions = 0,
            IntervalDays = 0,
            EaseFactor = DefaultEase,
            Lapses = 0,
            TotalReviews = 0,
            CorrectReviews = 0,
            LastGrade = 3,
            PendingChecks = EasyChecks,
            FirstSeenAt = now,
            LastReviewedAt = now,
            NextReviewAt = now,
        };

    // Người học tự đánh dấu đã thuộc
    public static UserVocabProgress Known(UserVocabProgress? existing, int userId, int vocabId, DateTime now)
    {
        var interval = Math.Max(existing?.IntervalDays ?? 0, MasteredIntervalDays);
        return new()
        {
            UserId = userId,
            VocabId = vocabId,
            Status = "MASTERED",
            Repetitions = (short)Math.Max((int)(existing?.Repetitions ?? 0), 2),
            IntervalDays = interval,
            EaseFactor = existing?.EaseFactor ?? DefaultEase,
            Lapses = existing?.Lapses ?? 0,
            TotalReviews = existing?.TotalReviews ?? 0,
            CorrectReviews = existing?.CorrectReviews ?? 0,
            LastGrade = 3,
            PendingChecks = 0,
            FirstSeenAt = existing?.FirstSeenAt ?? now,
            LastReviewedAt = now,
            NextReviewAt = now.AddDays(interval),
        };
    }

    // Sai thì học lại từ đầu; đúng đủ lượt thì tính lịch
    public static UserVocabProgress Check(UserVocabProgress existing, byte grade, DateTime now)
    {
        if (grade >= 1 && existing.PendingChecks <= 1)
        {
            var confirmed = Next(Restart(existing), existing.UserId, existing.VocabId, grade, now);
            confirmed.TotalReviews = existing.TotalReviews + 1;
            confirmed.CorrectReviews = existing.CorrectReviews + (grade >= 2 ? 1 : 0);
            return confirmed;
        }
        var result = Restart(existing);
        result.TotalReviews = existing.TotalReviews + 1;
        result.CorrectReviews = existing.CorrectReviews + (grade >= 2 ? 1 : 0);
        result.LastGrade = grade;
        result.LastReviewedAt = now;
        if (grade >= 1)
        {
            result.PendingChecks = (byte)(existing.PendingChecks - 1);
            result.NextReviewAt = now.AddDays(CheckGapDays);
        }
        else
        {
            result.PendingChecks = 0;
            result.EaseFactor = Math.Max(MinEase, existing.EaseFactor - 0.20m);
            result.NextReviewAt = now;
        }
        return result;
    }

    // Bản sao ở đầu chu kỳ (chưa lần lặp nào), giữ thống kê và thời điểm gặp lần đầu.
    private static UserVocabProgress Restart(UserVocabProgress p) =>
        new()
        {
            UserId = p.UserId,
            VocabId = p.VocabId,
            Status = "LEARNING",
            Repetitions = 0,
            IntervalDays = 0,
            EaseFactor = p.EaseFactor,
            Lapses = p.Lapses,
            TotalReviews = p.TotalReviews,
            CorrectReviews = p.CorrectReviews,
            LastGrade = p.LastGrade,
            PendingChecks = 0,
            FirstSeenAt = p.FirstSeenAt,
            LastReviewedAt = p.LastReviewedAt,
            NextReviewAt = p.NextReviewAt,
        };

    // existing null = từ chưa học
    public static UserVocabProgress Next(UserVocabProgress? existing, int userId, int vocabId, byte grade, DateTime now)
    {
        var reps = existing?.Repetitions ?? 0;
        var interval = existing?.IntervalDays ?? 0;
        var ease = existing?.EaseFactor ?? DefaultEase;
        var lapses = existing?.Lapses ?? 0;
        var next = now;

        switch (grade)
        {
            case 0:
                reps = 0;
                interval = 0;
                lapses++;
                ease = Math.Max(MinEase, ease - 0.20m);
                next = now.AddMinutes(AgainMinutes);
                break;
            case 1:
                interval = reps == 0 ? 1 : Math.Max(interval + 1, (int)Math.Round(interval * 1.2));
                reps = (short)Math.Max((int)reps, 1);
                ease = Math.Max(MinEase, ease - 0.15m);
                break;
            case 2:
                interval =
                    reps == 0 ? 1
                    : reps == 1 ? 3
                    : Math.Max(interval + 1, (int)Math.Round(interval * (double)ease));
                reps++;
                break;
            default:
                interval =
                    reps == 0 ? 4
                    : reps == 1 ? 7
                    : Math.Max(interval + 2, (int)Math.Round(interval * (double)ease * 1.3));
                reps++;
                ease = Math.Min(MaxEase, ease + 0.15m);
                break;
        }
        if (grade != 0)
        {
            interval = Math.Clamp(interval, 1, MaxIntervalDays);
            next = now.AddDays(interval);
        }

        return new UserVocabProgress
        {
            UserId = userId,
            VocabId = vocabId,
            Repetitions = reps,
            IntervalDays = interval,
            EaseFactor = ease,
            Lapses = lapses,
            Status = interval >= MasteredIntervalDays ? "MASTERED" : "LEARNING",
            TotalReviews = (existing?.TotalReviews ?? 0) + 1,
            CorrectReviews = (existing?.CorrectReviews ?? 0) + (grade >= 2 ? 1 : 0),
            LastGrade = grade,
            FirstSeenAt = existing?.FirstSeenAt ?? now,
            LastReviewedAt = now,
            NextReviewAt = next,
        };
    }

    // Số phút tới lần ôn sau cho 4 mức, hiện trên nút
    public static int[] PreviewMinutes(UserVocabProgress? existing, DateTime now)
    {
        var result = new int[4];
        for (byte g = 0; g < 4; g++)
            result[g] = (int)Math.Round((Next(existing, 0, 0, g, now).NextReviewAt - now).TotalMinutes);
        return result;
    }
}
