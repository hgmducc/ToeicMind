namespace ToeicMind.Repositories.Learning;

/// <summary>Một lượt Luyện thi đã nộp có điểm kỹ năng (bài kiểm tra đầu vào hoặc bài đủ 100 câu của kỹ năng).</summary>
public record ScoredAttemptRow(int AttemptId, string Scope, DateTime SubmittedAt, short? ListeningScaled, short? ReadingScaled);

/// <summary>Mục tiêu học đã lưu của người học (các cột mục tiêu của bảng Users, CHG-012). UpdatedAt = lần lưu gần nhất.</summary>
public record LearnerProfileRow(short? TargetScore, DateOnly? ExamDate, short? DailyMinutes, DateTime UpdatedAt);

/// <summary>Hợp đồng truy cập dữ liệu cá nhân hóa (CHG-007): mục tiêu người học, các lần đo điểm, lần thi thử gần nhất (xem LearnerProfileRepository).</summary>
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
