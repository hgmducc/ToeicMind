namespace ToeicMind.Repositories.Learning;

public record ScoredAttemptRow(
    int AttemptId,
    string Scope,
    DateTime SubmittedAt,
    short? ListeningScaled,
    short? ReadingScaled
);

public record LearnerProfileRow(short? TargetScore, DateOnly? ExamDate, short? DailyMinutes, DateTime UpdatedAt);

public interface ILearnerProfileRepository
{
    // null = người học chưa từng lưu mục tiêu (Users.ProfileUpdatedAt NULL).
    Task<LearnerProfileRow?> GetAsync(int userId);

    // Ghi mục tiêu vào dòng Users của người học.
    Task<LearnerProfileRow> SaveAsync(int userId, short? targetScore, DateOnly? examDate, short? dailyMinutes);

    // Các lượt Luyện thi có điểm kỹ năng, mới nhất trước.
    Task<List<ScoredAttemptRow>> GetScoredAttemptsAsync(int userId, int limit);

    // Thời điểm nộp bài thi thử gần nhất (Luyện thi trọn đề hoặc trọn phần Nghe/Đọc).
    Task<DateTime?> GetLastMockTestAtAsync(int userId);
}
