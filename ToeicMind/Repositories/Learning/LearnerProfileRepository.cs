using Microsoft.EntityFrameworkCore;
using ToeicMind.Data;

namespace ToeicMind.Repositories.Learning;

public class LearnerProfileRepository : ILearnerProfileRepository
{
    private readonly AppDbContext _db;

    public LearnerProfileRepository(AppDbContext db) => _db = db;

    public Task<LearnerProfileRow?> GetAsync(int userId) =>
        _db
            .Users.AsNoTracking()
            .Where(u => u.UserId == userId && u.ProfileUpdatedAt != null)
            .Select(u => new LearnerProfileRow(u.TargetScore, u.ExamDate, u.DailyMinutes, u.ProfileUpdatedAt!.Value))
            .FirstOrDefaultAsync();

    // Mỗi người học đúng một dòng Users nên chỉ cần UPDATE; ProfileUpdatedAt có giá trị = đã đặt mục tiêu.
    public async Task<LearnerProfileRow> SaveAsync(
        int userId,
        short? targetScore,
        DateOnly? examDate,
        short? dailyMinutes
    )
    {
        await _db
            .Users.Where(u => u.UserId == userId)
            .ExecuteUpdateAsync(s =>
                s.SetProperty(u => u.TargetScore, targetScore)
                    .SetProperty(u => u.ExamDate, examDate)
                    .SetProperty(u => u.DailyMinutes, dailyMinutes)
                    .SetProperty(u => u.ProfileUpdatedAt, DateTime.UtcNow)
            );
        return (await GetAsync(userId))!;
    }

    public Task<List<ScoredAttemptRow>> GetScoredAttemptsAsync(int userId, int limit) =>
        _db
            .Attempts.AsNoTracking()
            .Where(a =>
                a.UserId == userId
                && !a.IsDeleted
                && a.Status == AttemptStatus.Submitted
                && a.Mode == AttemptMode.Exam
                && (a.ListeningScaled != null || a.ReadingScaled != null)
            )
            .OrderByDescending(a => a.SubmittedAt)
            .Take(limit)
            .Select(a => new ScoredAttemptRow(
                a.AttemptId,
                a.Scope,
                a.SubmittedAt!.Value,
                a.ListeningScaled,
                a.ReadingScaled
            ))
            .ToListAsync();

    public Task<DateTime?> GetLastMockTestAtAsync(int userId) =>
        _db
            .Attempts.AsNoTracking()
            .Where(a =>
                a.UserId == userId
                && !a.IsDeleted
                && a.Status == AttemptStatus.Submitted
                && a.Mode == AttemptMode.Exam
                && (
                    a.Scope == AttemptScope.Full || a.Scope == AttemptScope.Listening || a.Scope == AttemptScope.Reading
                )
            )
            .MaxAsync(a => a.SubmittedAt);
}
