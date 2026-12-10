using Microsoft.EntityFrameworkCore;
using ToeicMind.DTOs.Exams.Response;
using ToeicMind.Models.Exams;
using ToeicMind.Models.Learning;
using ToeicMind.Services.Exams;

namespace ToeicMind.Repositories.Exams;

// CHG-015: họ nội dung. Nhóm chép từ ngân hàng ghi nhóm gốc ban đầu (OriginGroupId); sửa một nhóm trong họ thì các
// nhóm cùng họ ở đề khác được sửa theo ngay trong cùng giao dịch, mỗi đề giữ số câu của mình.
public partial class ExamContentRepository
{
    // Tình trạng sử dụng của đề để admin được cảnh báo trước khi sửa (không chặn).
    public async Task<ExamEditInfoDto?> GetEditInfoAsync(int examId)
    {
        if (await GuardAsync(examId) is not null)
            return null;
        var attempts = _db
            .Attempts.AsNoTracking()
            .Where(a =>
                !a.IsDeleted
                && (
                    a.ExamId == examId
                    || _db.AttemptAnswers.Any(x =>
                        x.AttemptId == a.AttemptId
                        && _db.Questions.Any(q => q.QuestionId == x.QuestionId && q.ExamId == examId)
                    )
                )
            );
        var groups = _db.QuestionGroups.AsNoTracking().Where(g => g.ExamId == examId && !g.IsDeleted);
        return new ExamEditInfoDto
        {
            HasHistory = await HasAttemptsAsync(examId),
            InProgressAttempts = await attempts.CountAsync(a => a.Status == AttemptStatus.InProgress),
            SubmittedAttempts = await attempts.CountAsync(a => a.Status == AttemptStatus.Submitted),
            LinkedGroupCount = await groups.CountAsync(g =>
                _db.QuestionGroups.Any(m =>
                    m.GroupId != g.GroupId
                    && m.ExamId != examId
                    && !m.IsDeleted
                    && !m.Exam.IsDeleted
                    && (
                        m.GroupId == (g.OriginGroupId ?? g.GroupId) || m.OriginGroupId == (g.OriginGroupId ?? g.GroupId)
                    )
                )
            ),
        };
    }

    // Các nhóm cùng họ với nhóm này ở đề khác còn dùng (để chép media tải lên sang).
    public async Task<List<QuestionGroup>> GetLinkedGroupsAsync(int groupId)
    {
        var self = await _db
            .QuestionGroups.AsNoTracking()
            .Where(g => g.GroupId == groupId)
            .Select(g => new { Root = g.OriginGroupId ?? g.GroupId, g.ExamId })
            .FirstOrDefaultAsync();
        if (self is null)
            return [];
        return await _db
            .QuestionGroups.AsNoTracking()
            .AsSplitQuery()
            .Include(g => g.Exam)
            .Include(g => g.Questions)
            .Include(g => g.ListeningItems)
                .ThenInclude(i => i.Clips)
            .Where(g =>
                g.GroupId != groupId
                && g.ExamId != self.ExamId
                && !g.IsDeleted
                && !g.Exam.IsDeleted
                && !g.Exam.ExamSet.IsDeleted
                && (g.GroupId == self.Root || g.OriginGroupId == self.Root)
            )
            .ToListAsync();
    }

    // Gán/đổi/tách liên kết của nhóm đang lưu trước khi ghi nội dung.
    private async Task<string?> LinkAsync(QuestionGroup group, int? requestedOrigin, bool detach)
    {
        int? root = group.OriginGroupId;
        if (requestedOrigin.HasValue && !detach)
        {
            var origin = await _db
                .QuestionGroups.AsNoTracking()
                .Where(g => g.GroupId == requestedOrigin)
                .Select(g => new
                {
                    g.GroupId,
                    g.OriginGroupId,
                    g.PartNo,
                })
                .FirstOrDefaultAsync();
            if (origin is null || origin.PartNo != group.PartNo)
                return "ORIGIN_GROUP_INVALID";
            root = origin.OriginGroupId ?? origin.GroupId;
        }
        else if (detach)
        {
            root = null;
        }

        var current = group.OriginGroupId ?? group.GroupId;
        if (group.GroupId != 0 && (root ?? group.GroupId) == current && !detach)
            return null;
        if (group.GroupId != 0 && root == group.GroupId)
            return null;
        // Nhóm gốc rời họ (tách hoặc đổi sang cụm khác): các bản sao còn lại nhận nhóm gốc mới.
        if (group.GroupId != 0 && group.OriginGroupId is null)
            await ReanchorAsync(group.GroupId);
        group.OriginGroupId = root;
        return null;
    }

    // Chọn bản sao còn dùng (ưu tiên đề chưa xóa, chép sớm nhất) làm nhóm gốc mới của họ; chuyển tiến độ học của họ sang
    // câu cùng vị trí ở nhóm gốc mới.
    private async Task ReanchorAsync(int rootId)
    {
        var members = await _db.QuestionGroups.Include(g => g.Exam).Where(g => g.OriginGroupId == rootId).ToListAsync();
        if (members.Count == 0)
            return;
        var anchor = members.OrderBy(m => m.IsDeleted || m.Exam.IsDeleted).ThenBy(m => m.GroupId).First();
        anchor.OriginGroupId = null;
        foreach (var member in members.Where(m => m != anchor))
            member.OriginGroupId = anchor.GroupId;
        await _db.SaveChangesAsync();
        await _db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            UPDATE p SET QuestionId = n.QuestionId
            FROM dbo.UserQuestionProgress p
            JOIN dbo.Question o ON o.QuestionId = p.QuestionId AND o.GroupId = {rootId}
            JOIN dbo.QuestionGroup og ON og.GroupId = o.GroupId
            JOIN dbo.QuestionGroup ng ON ng.GroupId = {anchor.GroupId}
            CROSS APPLY (SELECT TOP 1 q.QuestionId FROM dbo.Question q
                WHERE q.GroupId = ng.GroupId AND q.QuestionNo - ng.GroupOrder = o.QuestionNo - og.GroupOrder
                ORDER BY q.IsDeleted, q.DeletedAt DESC, q.QuestionId DESC) n
            WHERE NOT EXISTS (SELECT 1 FROM dbo.UserQuestionProgress x WHERE x.UserId = p.UserId AND x.QuestionId = n.QuestionId)
            """
        );
    }

    // Các nhóm cùng họ còn dùng ở đề khác (đề và bộ đề chưa xóa), nạp đủ nội dung để sửa.
    private Task<List<QuestionGroup>> LoadMembersAsync(IReadOnlyCollection<int> roots, int excludeExamId) =>
        _db
            .QuestionGroups.AsSplitQuery()
            .Include(g => g.Exam)
            .Include(g => g.Questions)
                .ThenInclude(q => q.Options)
            .Include(g => g.Questions)
                .ThenInclude(q => q.Vocabularies)
            .Include(g => g.ListeningItems)
                .ThenInclude(i => i.Clips)
                    .ThenInclude(c => c.Media)
            .Include(g => g.Tags)
            .Where(g =>
                g.ExamId != excludeExamId
                && !g.IsDeleted
                && !g.Exam.IsDeleted
                && !g.Exam.ExamSet.IsDeleted
                && (roots.Contains(g.GroupId) || (g.OriginGroupId != null && roots.Contains(g.OriginGroupId.Value)))
            )
            .ToListAsync();

    // Đồng bộ các nhóm vừa lưu sang nhóm cùng họ ở đề khác. Đề khác đang xuất bản không được phát sinh lỗi xuất bản mới.
    private async Task<(List<LinkedUpdateDto> Linked, string? Error, List<ExamIssueDto> Issues)> SyncFamiliesAsync(
        int examId,
        IReadOnlyList<QuestionGroup> saved
    )
    {
        var sources = saved.Where(g => !g.IsDeleted).ToList();
        var duplicate = sources.GroupBy(g => g.OriginGroupId ?? g.GroupId).FirstOrDefault(g => g.Count() > 1);
        if (duplicate is not null)
        {
            return (
                [],
                "EXAM_CONTENT_INVALID",
                [
                    new()
                    {
                        Code = "FAMILY_DUPLICATE",
                        Message =
                            $"Câu {string.Join(", ", duplicate.Select(Range))} cùng lấy từ một nhóm gốc. Mỗi đề chỉ dùng nhóm gốc đó một lần.",
                        PartNo = duplicate.First().PartNo,
                    },
                ]
            );
        }

        var roots = sources.Select(g => g.OriginGroupId ?? g.GroupId).ToList();
        var members = (await LoadMembersAsync(roots, examId)).ToLookup(m => m.OriginGroupId ?? m.GroupId);
        var pairs = sources
            .SelectMany(source =>
                members[source.OriginGroupId ?? source.GroupId]
                    .Where(m => m.GroupId != source.GroupId)
                    .Select(target => (Source: source, Target: target))
            )
            .ToList();
        if (pairs.Count == 0)
            return ([], null, []);

        var sizeIssues = pairs
            .Where(p => Live(p.Source).Count != Live(p.Target).Count)
            .GroupBy(p => p.Source)
            .Select(g => new ExamIssueDto
            {
                Code = "FAMILY_SIZE_MISMATCH",
                Message =
                    $"Câu {Range(g.Key)} đang liên kết với nhóm ở đề {string.Join(", ", g.Select(p => p.Target.Exam.ExamCode).Distinct())} nên phải giữ {Live(g.First().Target).Count} câu. Bấm “Tách liên kết” nếu muốn đổi số câu.",
                PartNo = g.Key.PartNo,
            })
            .ToList();
        if (sizeIssues.Count > 0)
            return ([], "EXAM_CONTENT_INVALID", sizeIssues);

        // Đề khác đang xuất bản: ghi nhận lỗi hiện có để chỉ chặn lỗi mới do đồng bộ gây ra.
        var published = pairs.Select(p => p.Target.Exam).Where(e => e.Status == "PUBLISHED").DistinctBy(e => e.ExamId);
        var before = new Dictionary<int, List<ExamIssueDto>>();
        foreach (var exam in published)
            before[exam.ExamId] = await PublishIssuesAsync(exam.ExamId, false);

        var now = DateTime.UtcNow;
        var changed = new List<QuestionGroup>();
        var pendingCorrect = new List<QuestionOption>();
        foreach (var (source, target) in pairs)
        {
            var fingerprint = Fingerprint(target);
            Apply(source, target, now, pendingCorrect);
            if (Fingerprint(target) == fingerprint)
                continue;
            target.UpdatedAt = now;
            changed.Add(target);
        }
        // Hạ cờ đúng trước, bật cờ mới sau để không va unique index đáp án đúng ở trạng thái trung gian.
        await _db.SaveChangesAsync();
        foreach (var option in pendingCorrect)
            option.IsCorrect = true;
        await _db.SaveChangesAsync();
        if (changed.Count == 0)
            return ([], null, []);

        var examIds = changed.Select(g => g.ExamId).Distinct().ToList();
        await _db
            .Exams.Where(e => examIds.Contains(e.ExamId))
            .ExecuteUpdateAsync(s => s.SetProperty(e => e.UpdatedAt, now));
        var issues = new List<ExamIssueDto>();
        foreach (var (id, old) in before.Where(b => examIds.Contains(b.Key)))
        {
            var code = changed.First(g => g.ExamId == id).Exam.ExamCode;
            issues.AddRange(
                NewIssues(old, await PublishIssuesAsync(id, false))
                    .Select(i => new ExamIssueDto
                    {
                        Code = i.Code,
                        Message =
                            $"Đề {code} đang xuất bản dùng chung nội dung này: {i.Message} Bổ sung ở nhóm đang sửa, hoặc bấm “Tách liên kết”.",
                        PartNo = i.PartNo,
                    })
            );
        }
        if (issues.Count > 0)
            return ([], "EXAM_PUBLISHED_INVALID", issues);

        return (
            changed
                .GroupBy(g => g.Exam)
                .Select(g => new LinkedUpdateDto
                {
                    ExamId = g.Key.ExamId,
                    ExamCode = g.Key.ExamCode,
                    ExamTitle = g.Key.Title,
                    QuestionRanges = g.OrderBy(x => x.GroupOrder).Select(Range).ToList(),
                })
                .OrderBy(u => u.ExamCode)
                .ToList(),
            null,
            []
        );
    }

    private static List<Question> Live(QuestionGroup group) =>
        group.Questions.Where(q => !q.IsDeleted).OrderBy(q => q.QuestionNo).ToList();

    private static string Range(QuestionGroup group)
    {
        var numbers = Live(group).Select(q => q.QuestionNo).ToList();
        if (numbers.Count == 0)
            return group.GroupOrder.ToString();
        return numbers[0] == numbers[^1] ? $"{numbers[0]}" : $"{numbers[0]}–{numbers[^1]}";
    }

    // Chép nội dung nhóm nguồn sang nhóm đích (cùng Part, cùng số câu), đánh lại số câu theo vị trí của nhóm đích.
    // Media không chép ở đây: tệp được chép khi tải lên (ExamMediaService).
    private void Apply(QuestionGroup source, QuestionGroup target, DateTime now, List<QuestionOption> pendingCorrect)
    {
        var sourceQuestions = Live(source);
        var targetQuestions = Live(target);
        var map = QuestionRenumber.Map(
            sourceQuestions.Select(q => q.QuestionNo),
            targetQuestions.Select(q => q.QuestionNo)
        );
        string? Re(string? text) => QuestionRenumber.Apply(text, map);

        target.CategoryId = source.CategoryId;
        target.GroupLevelNo = source.GroupLevelNo;
        target.PassageHtml = Re(source.PassageHtml);
        target.TranscriptEn = Re(source.TranscriptEn);
        target.TranslationVi = Re(source.TranslationVi);
        var tagIds = source.Tags.Select(t => t.SpecialTagId).ToHashSet();
        foreach (var tag in target.Tags.Where(t => !tagIds.Contains(t.SpecialTagId)).ToList())
        {
            target.Tags.Remove(tag);
            _db.QuestionGroupTags.Remove(tag);
        }
        foreach (var id in tagIds.Where(id => target.Tags.All(t => t.SpecialTagId != id)))
            target.Tags.Add(new QuestionGroupTag { SpecialTagId = id, PartNo = target.PartNo });

        foreach (var (from, to) in sourceQuestions.Zip(targetQuestions))
        {
            to.LevelNo = from.LevelNo;
            to.QuestionText = Re(from.QuestionText);
            to.Explanation = Re(from.Explanation);
            to.OptionExplanations = Re(from.OptionExplanations);
            foreach (var option in from.Options)
            {
                var stored = to.Options.FirstOrDefault(o => o.OptionLabel == option.OptionLabel);
                if (stored is null)
                {
                    stored = new QuestionOption { OptionLabel = option.OptionLabel };
                    to.Options.Add(stored);
                }
                stored.OptionText = option.OptionText;
                if (option.IsCorrect && !stored.IsCorrect)
                    pendingCorrect.Add(stored);
                else
                    stored.IsCorrect = option.IsCorrect;
            }
            SyncContexts(from, to, now);
            if (_db.Entry(to).State == EntityState.Modified)
                to.UpdatedAt = now;
        }
        SyncClips(source, target, map, now);
    }

    // Từ vựng theo câu: khớp theo (từ, dạng xuất hiện); sửa tại chỗ, thêm mục thiếu, xóa mềm mục thừa.
    private static void SyncContexts(Question from, Question to, DateTime now)
    {
        var wanted = from.Vocabularies.Where(v => !v.IsDeleted).ToList();
        var kept = new HashSet<VocabularyContext>();
        foreach (var context in wanted)
        {
            var old = to.Vocabularies.FirstOrDefault(v =>
                !v.IsDeleted
                && !kept.Contains(v)
                && v.VocabId == context.VocabId
                && string.Equals(v.SurfaceForm, context.SurfaceForm, StringComparison.OrdinalIgnoreCase)
            );
            if (old is null)
            {
                old = new VocabularyContext { VocabId = context.VocabId, SurfaceForm = context.SurfaceForm };
                to.Vocabularies.Add(old);
            }
            old.ContextMeaningVi = context.ContextMeaningVi;
            old.ExampleEn = context.ExampleEn;
            old.ExampleVi = context.ExampleVi;
            kept.Add(old);
        }
        foreach (var old in to.Vocabularies.Where(v => !v.IsDeleted && !kept.Contains(v)))
        {
            old.IsDeleted = true;
            old.DeletedAt = now;
        }
    }

    // Audio cắt (Nghe chép) khớp theo thứ tự clip; clip thừa ở nhóm đích bị xóa mềm cùng audio của nó.
    private static void SyncClips(QuestionGroup source, QuestionGroup target, Dictionary<int, int> map, DateTime now)
    {
        var clips = source
            .ListeningItems.Where(i => !i.IsDeleted)
            .SelectMany(i => i.Clips)
            .Where(c => !c.IsDeleted)
            .ToList();
        var item = target.ListeningItems.FirstOrDefault(i => !i.IsDeleted);
        if (item is null)
        {
            if (clips.Count == 0)
                return;
            item = new ListeningItem
            {
                PartNo = target.PartNo,
                CreatedAt = now,
                UpdatedAt = now,
            };
            target.ListeningItems.Add(item);
        }
        var seqs = clips.Select(c => c.SeqNo).ToHashSet();
        foreach (var old in item.Clips.Where(c => !c.IsDeleted && !seqs.Contains(c.SeqNo)))
        {
            old.IsDeleted = true;
            old.DeletedAt = now;
            foreach (var media in old.Media.Where(m => !m.IsDeleted))
            {
                media.IsDeleted = true;
                media.DeletedAt = now;
            }
        }
        foreach (var clip in clips)
        {
            var stored = item.Clips.FirstOrDefault(c => !c.IsDeleted && c.SeqNo == clip.SeqNo);
            if (stored is null)
            {
                stored = new ListeningClip
                {
                    PartNo = target.PartNo,
                    SeqNo = clip.SeqNo,
                    CreatedAt = now,
                };
                item.Clips.Add(stored);
            }
            stored.ClipKey = clip.ClipKey;
            stored.ClipRole = clip.ClipRole;
            stored.TranscriptEn = QuestionRenumber.Apply(clip.TranscriptEn, map) ?? string.Empty;
            stored.TranslationVi = QuestionRenumber.Apply(clip.TranslationVi, map);
            stored.Speaker = clip.Speaker;
            stored.SourceAudio = clip.SourceAudio;
            stored.ClipAudio = clip.ClipAudio;
            stored.TextSource = clip.TextSource;
            stored.StartSec = clip.StartSec;
            stored.EndSec = clip.EndSec;
            stored.DurationSec = clip.DurationSec;
        }
    }

    // Dấu vân nội dung của nhóm để biết nhóm đích có thực sự đổi không (báo lại cho admin).
    private static string Fingerprint(QuestionGroup group) =>
        string.Join(
            '\u001f',
            new object?[]
            {
                group.CategoryId,
                group.GroupLevelNo,
                group.PassageHtml,
                group.TranscriptEn,
                group.TranslationVi,
                string.Join(',', group.Tags.Select(t => t.SpecialTagId).Order()),
            }
                .Concat(
                    Live(group)
                        .SelectMany(q =>
                            new object?[]
                            {
                                q.LevelNo,
                                q.QuestionText,
                                q.Explanation,
                                q.OptionExplanations,
                                string.Join(
                                    ';',
                                    q.Options.OrderBy(o => o.OptionLabel)
                                        .Select(o => $"{o.OptionLabel}{(o.IsCorrect ? "*" : "")}{o.OptionText}")
                                ),
                                string.Join(
                                    ';',
                                    q.Vocabularies.Where(v => !v.IsDeleted)
                                        .OrderBy(v => v.VocabId)
                                        .ThenBy(v => v.SurfaceForm)
                                        .Select(v =>
                                            $"{v.VocabId}|{v.SurfaceForm}|{v.ContextMeaningVi}|{v.ExampleEn}|{v.ExampleVi}"
                                        )
                                ),
                            }
                        )
                )
                .Concat(
                    group
                        .ListeningItems.Where(i => !i.IsDeleted)
                        .SelectMany(i => i.Clips)
                        .Where(c => !c.IsDeleted)
                        .OrderBy(c => c.SeqNo)
                        .Select(c =>
                            $"{c.SeqNo}|{c.ClipKey}|{c.ClipRole}|{c.TranscriptEn}|{c.TranslationVi}|{c.Speaker}|{c.StartSec}|{c.EndSec}"
                        )
                )
        );
}
