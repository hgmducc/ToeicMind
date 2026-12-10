using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using ToeicMind.Data;
using ToeicMind.DTOs.Exams.Response;
using ToeicMind.Models.Exams;

namespace ToeicMind.Repositories.Exams;

// Chia nhiều file partial: Package, Groups, Directions, Media, Publishing
public partial class ExamContentRepository : IExamContentRepository
{
    private static readonly TimeSpan CatalogTtl = TimeSpan.FromMinutes(10);

    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public ExamContentRepository(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    // Danh mục (Part, Level, phân loại, cờ đặc biệt) ít đổi và dùng chung cho mọi người dùng (kể cả khách) nên giữ
    // trong RAM vài phút.
    public async Task<ExamCatalogDto> GetCatalogAsync() => (await _cache.GetOrCreateAsync("exam:catalog", entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = CatalogTtl;
                return LoadCatalogAsync();
            }))!;

    private async Task<ExamCatalogDto> LoadCatalogAsync() =>
        new()
        {
            Parts = await _db
                .PartSettings.AsNoTracking()
                .OrderBy(p => p.PartNo)
                .Select(p => new PartCatalogDto
                {
                    PartNo = p.PartNo,
                    PartName = p.PartName,
                    Skill = p.Skill,
                    StandardQuestionCount = p.StandardQuestionCount,
                    OptionCount = p.OptionCount,
                    DefaultSecondsPerQuestion = p.DefaultSecondsPerQuestion,
                })
                .ToListAsync(),
            Levels = await _db
                .LevelBands.AsNoTracking()
                .OrderBy(l => l.LevelNo)
                .Select(l => new LevelCatalogDto
                {
                    LevelNo = l.LevelNo,
                    NameVi = l.NameVi,
                    ShortLabel = l.ShortLabel,
                })
                .ToListAsync(),
            Categories = await _db
                .QuestionCategories.AsNoTracking()
                .Where(c => c.IsActive)
                .OrderBy(c => c.PartNo)
                .ThenBy(c => c.SortOrder)
                .ThenBy(c => c.CategoryId)
                .Select(c => new CategoryCatalogDto
                {
                    CategoryId = c.CategoryId,
                    PartNo = c.PartNo,
                    ParentCategoryId = c.ParentCategoryId,
                    Code = c.Code,
                    NameVi = c.NameVi,
                    NameEn = c.NameEn,
                    SortOrder = c.SortOrder,
                    IsLeaf = !_db.QuestionCategories.Any(child => child.ParentCategoryId == c.CategoryId),
                })
                .ToListAsync(),
            SpecialTags = await _db
                .SpecialTags.AsNoTracking()
                .OrderBy(t => t.PartNo)
                .ThenBy(t => t.SpecialTagId)
                .Select(t => new SpecialTagCatalogDto
                {
                    SpecialTagId = t.SpecialTagId,
                    PartNo = t.PartNo,
                    Code = t.Code,
                    NameVi = t.NameVi,
                })
                .ToListAsync(),
        };

    public async Task<bool> HasAttemptsAsync(int examId) =>
        await _db.Database.SqlQuery<int>($"SELECT CONVERT(int,dbo.fn_ExamHasHistory({examId})) AS Value").SingleAsync()
        == 1;

    public Task<string?> GetImportSourceAsync(int examId) =>
        _db
            .Exams.AsNoTracking()
            .Where(e => e.ExamId == examId && !e.IsDeleted && !e.ExamSet.IsDeleted)
            .Select(e => e.ImportSourceJson)
            .FirstOrDefaultAsync();

    // CHG-015 bỏ khóa nội dung Q05: đề đã có lượt làm hoặc đang xuất bản vẫn sửa được; chỉ cần đề và bộ đề còn hoạt động.
    // Đề đang xuất bản phải luôn đủ điều kiện xuất bản: thay đổi làm phát sinh lỗi mới thì bị hủy (xem ChangeAsync).
    private async Task<string?> GuardAsync(int? examId) =>
        !examId.HasValue
        || await _db.Exams.AsNoTracking().AnyAsync(e => e.ExamId == examId && !e.IsDeleted && !e.ExamSet.IsDeleted)
            ? null
            : "EXAM_NOT_FOUND";

    private Task<bool> IsPublishedAsync(int examId) =>
        _db.Exams.AsNoTracking().AnyAsync(e => e.ExamId == examId && e.Status == "PUBLISHED");

    // Lỗi xuất bản về nội dung; bỏ lỗi thiếu media vì media được tải/chép sau khi lưu nội dung.
    private static readonly string[] MediaIssueCodes = ["AUDIO_REQUIRED", "IMAGE_REQUIRED"];

    private async Task<List<ExamIssueDto>> PublishIssuesAsync(int examId, bool includeMedia) =>
        (await ValidatePublishAsync(examId)).Where(i => includeMedia || !MediaIssueCodes.Contains(i.Code)).ToList();

    // Lỗi có sau thay đổi mà trước đó chưa có (đề đang xuất bản có thể đã có lỗi cũ; chỉ chặn lỗi mới phát sinh).
    private static List<ExamIssueDto> NewIssues(List<ExamIssueDto> before, List<ExamIssueDto> after) =>
        after
            .Where(a =>
                !before.Any(b =>
                    b.Code == a.Code && b.PartNo == a.PartNo && b.GroupId == a.GroupId && b.QuestionId == a.QuestionId
                )
            )
            .ToList();

    private async Task<(T? Result, string? Error)> ChangeAsync<T>(
        int? examId,
        Func<Task<(T? Result, string? Error)>> change
    )
        where T : class
    {
        try
        {
            // Lô nhập dùng cùng transaction; lỗi bất kỳ được rollback ở SavePackageAsync (lô tự kiểm tra đề xuất bản).
            await using var transaction = _db.Database.CurrentTransaction is null
                ? await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable)
                : null;
            var error = await GuardAsync(examId);
            if (error is not null)
                return (null, error);
            var before =
                transaction is not null && examId.HasValue && await IsPublishedAsync(examId.Value)
                    ? await PublishIssuesAsync(examId.Value, true)
                    : null;
            var result = await change();
            if (result.Error is not null)
                return result;
            if (examId.HasValue)
            {
                await _db
                    .Exams.Where(e => e.ExamId == examId)
                    .ExecuteUpdateAsync(s => s.SetProperty(e => e.UpdatedAt, DateTime.UtcNow));
            }

            await _db.SaveChangesAsync();
            if (before is not null && NewIssues(before, await PublishIssuesAsync(examId!.Value, true)).Count > 0)
                return (null, "EXAM_PUBLISHED_INVALID");
            if (transaction is not null)
                await transaction.CommitAsync();
            return result;
        }
        catch (Exception ex) when (SqlError(ex, 1205))
        {
            return (null, "CONCURRENT_CHANGE");
        }
        catch (DbUpdateException ex) when (SqlError(ex, 2601) || SqlError(ex, 2627))
        {
            return (null, "EXAM_CONTENT_CONFLICT");
        }
    }

    private static bool SqlError(Exception exception, int number) =>
        exception is SqlException sql && sql.Number == number
        || exception.InnerException is SqlException inner && inner.Number == number;
}
