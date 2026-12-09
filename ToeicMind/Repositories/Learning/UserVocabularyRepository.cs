using Microsoft.EntityFrameworkCore;
using ToeicMind.Data;

namespace ToeicMind.Repositories.Learning;

public class UserVocabularyRepository : IUserVocabularyRepository
{
    private readonly AppDbContext _db;

    public UserVocabularyRepository(AppDbContext db) => _db = db;

    // Ghép bộ từ cá nhân với từ hệ thống (nếu có) thành một dòng để hiển thị.
    // setId: null = mọi bộ, 0 = từ lưu trước khi có bộ riêng.
    private IQueryable<UserVocabularyDto> Rows(
        int userId,
        string? search,
        out IQueryable<UserVocabulary> filtered,
        int? setId = null
    )
    {
        var mine = _db.UserVocabularies.AsNoTracking().Where(u => u.UserId == userId);
        if (setId is { } set)
            mine = set == 0 ? mine.Where(u => u.UserVocabSetId == null) : mine.Where(u => u.UserVocabSetId == set);
        var rows =
            from u in mine
            join v in _db.Vocabularies.AsNoTracking() on u.VocabId equals v.VocabId into vj
            from v in vj.DefaultIfEmpty()
            select new { u, v };
        if (!string.IsNullOrWhiteSpace(search))
        {
            var keyword = search.Trim();
            rows = rows.Where(x =>
                (x.u.CustomWord ?? x.v.Lemma).Contains(keyword)
                || (x.u.CustomMeaning ?? x.v.MeaningVi).Contains(keyword)
            );
        }
        filtered = rows.Select(x => x.u);
        return rows.OrderByDescending(x => x.u.UserVocabId)
            .Select(x => new UserVocabularyDto
            {
                UserVocabId = x.u.UserVocabId,
                UserVocabSetId = x.u.UserVocabSetId,
                VocabId = x.u.VocabId,
                Word = x.u.CustomWord ?? x.v.Lemma,
                Meaning = x.u.CustomMeaning ?? x.v.MeaningVi,
                Example = x.u.CustomExample,
                Pos = x.v.PosCode,
                Cefr = x.v.CefrLevel,
                Ipa = x.v.IpaUs,
                SourceQuestionId = x.u.SourceQuestionId,
                CreatedAt = x.u.CreatedAt,
            });
    }

    public async Task<(List<UserVocabularyDto> Items, int TotalCount)> ListAsync(
        int userId,
        UserVocabularyListRequestDto query
    )
    {
        var rows = Rows(userId, query.Search, out var filtered, query.SetId);
        var total = await filtered.CountAsync();
        var items = await rows.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize).ToListAsync();
        return (items, total);
    }

    public Task<bool> SystemVocabularyExistsAsync(int vocabId) =>
        _db.Vocabularies.AnyAsync(v => v.VocabId == vocabId && !v.IsDeleted);

    public Task<bool> QuestionExistsAsync(int questionId) =>
        _db.Questions.AnyAsync(q => q.QuestionId == questionId && !q.IsDeleted);

    // Chống trùng trong cùng một bộ; cùng một từ được nằm ở nhiều bộ.
    public Task<bool> ExistsAsync(int userId, int setId, int? vocabId, string? customWord) =>
        vocabId is not null
            ? _db.UserVocabularies.AnyAsync(u =>
                u.UserId == userId && u.UserVocabSetId == setId && u.VocabId == vocabId
            )
            : _db.UserVocabularies.AnyAsync(u =>
                u.UserId == userId && u.UserVocabSetId == setId && u.CustomWord == customWord
            );

    // Bộ riêng theo thứ tự tạo, kèm số từ; nhóm Id 0 cho các từ lưu trước khi có bộ riêng (chỉ khi còn từ).
    public async Task<List<UserVocabSetDto>> ListSetsAsync(int userId)
    {
        var counts = (
            await _db
                .UserVocabularies.AsNoTracking()
                .Where(u => u.UserId == userId)
                .GroupBy(u => u.UserVocabSetId)
                .Select(g => new
                {
                    SetId = g.Key,
                    Total = g.Count(),
                    Learnable = g.Count(u => u.VocabId != null),
                })
                .ToListAsync()
        ).ToDictionary(c => c.SetId ?? 0);
        var sets = await _db
            .UserVocabSets.AsNoTracking()
            .Where(s => s.UserId == userId)
            .OrderBy(s => s.CreatedAt)
            .ThenBy(s => s.UserVocabSetId)
            .ToListAsync();
        var result = sets.Select(s => new UserVocabSetDto
            {
                UserVocabSetId = s.UserVocabSetId,
                Name = s.Name,
                CreatedAt = s.CreatedAt,
                WordCount = counts.GetValueOrDefault(s.UserVocabSetId)?.Total ?? 0,
                LearnableCount = counts.GetValueOrDefault(s.UserVocabSetId)?.Learnable ?? 0,
            })
            .ToList();
        if (counts.TryGetValue(0, out var unsorted))
        {
            result.Add(
                new UserVocabSetDto
                {
                    UserVocabSetId = 0,
                    Name = "Từ đã lưu trước đây",
                    IsUnsorted = true,
                    WordCount = unsorted.Total,
                    LearnableCount = unsorted.Learnable,
                }
            );
        }

        return result;
    }

    public Task<bool> SetExistsAsync(int userId, int setId) =>
        _db.UserVocabSets.AnyAsync(s => s.UserId == userId && s.UserVocabSetId == setId);

    public Task<bool> SetNameTakenAsync(int userId, string name, int? exceptSetId) =>
        _db.UserVocabSets.AnyAsync(s => s.UserId == userId && s.Name == name && s.UserVocabSetId != exceptSetId);

    public async Task<UserVocabSetDto> AddSetAsync(UserVocabSet entity)
    {
        _db.UserVocabSets.Add(entity);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();
        return new UserVocabSetDto
        {
            UserVocabSetId = entity.UserVocabSetId,
            Name = entity.Name,
            CreatedAt = entity.CreatedAt,
        };
    }

    public Task RenameSetAsync(int userId, int setId, string name, DateTime now) =>
        _db
            .UserVocabSets.Where(s => s.UserId == userId && s.UserVocabSetId == setId)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Name, name).SetProperty(x => x.UpdatedAt, now));

    // Xóa từ trong bộ rồi xóa bộ trong một giao dịch (FK từ → bộ không cascade để tránh hai đường cascade từ Users).
    public async Task<bool> DeleteSetAsync(int userId, int setId)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();
        await _db.UserVocabularies.Where(u => u.UserId == userId && u.UserVocabSetId == setId).ExecuteDeleteAsync();
        var deleted = await _db
            .UserVocabSets.Where(s => s.UserId == userId && s.UserVocabSetId == setId)
            .ExecuteDeleteAsync();
        await transaction.CommitAsync();
        return deleted > 0;
    }

    public async Task<UserVocabularyDto> AddAsync(UserVocabulary entity)
    {
        _db.UserVocabularies.Add(entity);
        await _db.SaveChangesAsync();
        _db.ChangeTracker.Clear();
        return await Rows(entity.UserId, null, out _).Where(i => i.UserVocabId == entity.UserVocabId).FirstAsync();
    }

    public async Task<bool> DeleteAsync(int userId, int userVocabId) =>
        await _db.UserVocabularies.Where(u => u.UserId == userId && u.UserVocabId == userVocabId).ExecuteDeleteAsync()
        > 0;
}
