using Microsoft.EntityFrameworkCore;
using ToeicMind.DTOs.Exams.Response;
using ToeicMind.Models.Exams;

namespace ToeicMind.Repositories.Exams;

// Tệp media (audio/ảnh) gắn với nhóm, clip hoặc hướng dẫn.
public partial class ExamContentRepository
{
    public Task<MediaFile?> GetMediaAsync(int id) =>
        _db
            .Media.AsNoTracking()
            .Include(m => m.Group)
            .Include(m => m.Direction)
            .Include(m => m.Clip)
                .ThenInclude(c => c!.Item)
                    .ThenInclude(i => i.Group)
            .FirstOrDefaultAsync(m =>
                m.MediaId == id
                && !m.IsDeleted
                &&
                // Clip của bộ sưu tầm (TH2, không có nhóm) chỉ cần bộ clip chưa xóa; clip cắt từ đề cần nhóm và đề chưa
                // xóa.
                (
                    !m.ClipId.HasValue
                    || (
                        !m.Clip!.IsDeleted
                        && !m.Clip.Item.IsDeleted
                        && (
                            !m.Clip.Item.GroupId.HasValue
                            || (!m.Clip.Item.Group!.IsDeleted && !m.Clip.Item.Group.Exam.IsDeleted)
                        )
                    )
                )
                && (!m.GroupId.HasValue || (!m.Group!.IsDeleted && !m.Group.Exam.IsDeleted))
                && (!m.DirectionId.HasValue || !m.Direction!.IsDeleted)
            );

    public Task<bool> IsMediaKeyRegisteredAsync(string key) =>
        _db.Media.AsNoTracking().AnyAsync(m => m.StorageKey == key);

    public Task<(MediaFile? Result, string? Error)> SaveMediaAsync(MediaFile requested, int? examId) =>
        ChangeAsync<MediaFile>(examId, async () =>
        {
            if (requested.ClipId.HasValue)
            {
                var clip = await _db
                    .ListeningClips.AsNoTracking()
                    .Include(c => c.Item)
                        .ThenInclude(i => i.Group)
                    .FirstOrDefaultAsync(c =>
                        c.ClipId == requested.ClipId
                        && !c.IsDeleted
                        && !c.Item.IsDeleted
                        && !c.Item.Group!.IsDeleted
                        && c.Item.Group.ExamId == examId
                    );
                if (clip is null)
                    return (null, "CLIP_NOT_FOUND");
                if (requested.MediaType != "AUDIO")
                    return (null, "MEDIA_TYPE_INVALID");
            }
            else if (requested.GroupId.HasValue)
            {
                var group = await _db
                    .QuestionGroups.AsNoTracking()
                    .FirstOrDefaultAsync(g => g.GroupId == requested.GroupId && g.ExamId == examId && !g.IsDeleted);
                if (group is null)
                    return (null, "GROUP_NOT_FOUND");
                requested.PartNo = group.PartNo;
                if (requested.MediaType == "AUDIO" && group.PartNo > 4)
                    return (null, "AUDIO_NOT_ALLOWED");
            }
            else
            {
                var direction = await _db
                    .ExamDirections.AsNoTracking()
                    .FirstOrDefaultAsync(d =>
                        d.DirectionId == requested.DirectionId && d.ExamId == examId && !d.IsDeleted
                    );
                if (direction is null)
                    return (null, "DIRECTION_NOT_FOUND");
            }
            if (requested.MediaType == "AUDIO" || requested.DirectionId.HasValue)
            {
                var replaced = await _db
                    .Media.Where(m =>
                        !m.IsDeleted
                        && m.MediaType == requested.MediaType
                        && (
                            (requested.GroupId.HasValue && m.GroupId == requested.GroupId)
                            || (requested.ClipId.HasValue && m.ClipId == requested.ClipId)
                            || (requested.DirectionId.HasValue && m.DirectionId == requested.DirectionId)
                        )
                    )
                    .ToListAsync();
                foreach (var media in replaced)
                {
                    media.IsDeleted = true;
                    media.DeletedAt = DateTime.UtcNow;
                }
                await _db.SaveChangesAsync();
            }
            _db.Media.Add(requested);
            return (requested, null);
        });

    // Nhóm nguồn trong ngân hàng (thuộc đề bất kỳ còn hoạt động), kèm media của nhóm và của clip.
    public Task<QuestionGroup?> GetSourceGroupAsync(int groupId) =>
        Groups().FirstOrDefaultAsync(g => g.GroupId == groupId && !g.IsDeleted && !g.Exam.IsDeleted);

    // Thay toàn bộ media của nhóm (gồm media clip) bằng danh sách mới trong một giao dịch.
    public Task<(List<MediaFile>? Result, string? Error)> ReplaceGroupMediaAsync(
        int examId,
        int groupId,
        List<MediaFile> media
    ) => ChangeAsync<List<MediaFile>>(examId, async () =>
        {
            if (!await _db.QuestionGroups.AnyAsync(g => g.GroupId == groupId && g.ExamId == examId && !g.IsDeleted))
                return (null, "GROUP_NOT_FOUND");
            var clipIds = await _db
                .ListeningClips.Where(c => c.Item.GroupId == groupId && !c.Item.IsDeleted)
                .Select(c => c.ClipId)
                .ToListAsync();
            if (media.Any(m => m.ClipId.HasValue && !clipIds.Contains(m.ClipId.Value)))
                return (null, "CLIP_NOT_FOUND");
            var old = await _db
                .Media.Where(m =>
                    !m.IsDeleted && (m.GroupId == groupId || (m.ClipId != null && clipIds.Contains(m.ClipId.Value)))
                )
                .ToListAsync();
            foreach (var item in old)
            {
                item.IsDeleted = true;
                item.DeletedAt = DateTime.UtcNow;
            }
            // Lưu phần xóa mềm trước để không va unique index audio của nhóm/clip khi thêm bản mới.
            await _db.SaveChangesAsync();
            _db.Media.AddRange(media);
            return (media, null);
        });

    public async Task<string?> DeleteMediaAsync(int id)
    {
        var current = await GetMediaAsync(id);
        if (current is null)
            return "MEDIA_NOT_FOUND";
        var examId = current.Group?.ExamId ?? current.Direction?.ExamId ?? current.Clip?.Item.Group?.ExamId;
        var (_, error) = await ChangeAsync<MediaFile>(examId, async () =>
        {
            var media = await _db.Media.FirstAsync(m => m.MediaId == id);
            media.IsDeleted = true;
            media.DeletedAt = DateTime.UtcNow;
            // CHG-015: xóa luôn tệp tương ứng ở nhóm cùng họ (cùng loại và thứ tự, hoặc audio cùng thứ tự clip).
            var group = current.Group ?? current.Clip?.Item.Group;
            if (group is null)
                return (media, null);
            var root = group.OriginGroupId ?? group.GroupId;
            var linked = _db.QuestionGroups.Where(g =>
                g.GroupId != group.GroupId
                && g.ExamId != group.ExamId
                && !g.IsDeleted
                && !g.Exam.IsDeleted
                && (g.GroupId == root || g.OriginGroupId == root)
            );
            var targets = current.ClipId.HasValue
                ? await _db
                    .Media.Include(m => m.Clip!.Item.Group!.Exam)
                    .Where(m =>
                        !m.IsDeleted
                        && m.ClipId != null
                        && !m.Clip!.IsDeleted
                        && m.Clip.SeqNo == current.Clip!.SeqNo
                        && linked.Any(g => g.GroupId == m.Clip.Item.GroupId)
                    )
                    .ToListAsync()
                : await _db
                    .Media.Include(m => m.Group!.Exam)
                    .Where(m =>
                        !m.IsDeleted
                        && m.GroupId != null
                        && m.MediaType == current.MediaType
                        && m.SortOrder == current.SortOrder
                        && linked.Any(g => g.GroupId == m.GroupId)
                    )
                    .ToListAsync();
            targets = targets
                .GroupBy(m => m.GroupId ?? m.ClipId)
                .Select(g => g.OrderBy(m => m.MediaId).First())
                .ToList();
            var exams = targets
                .Select(m => m.Group?.Exam ?? m.Clip!.Item.Group!.Exam)
                .Where(e => e.Status == "PUBLISHED")
                .DistinctBy(e => e.ExamId)
                .ToList();
            var before = new Dictionary<int, List<ExamIssueDto>>();
            foreach (var exam in exams)
                before[exam.ExamId] = await PublishIssuesAsync(exam.ExamId, true);
            foreach (var target in targets)
            {
                target.IsDeleted = true;
                target.DeletedAt = DateTime.UtcNow;
            }
            await _db.SaveChangesAsync();
            foreach (var (examId, old) in before)
            {
                if (NewIssues(old, await PublishIssuesAsync(examId, true)).Count > 0)
                    return (null, "EXAM_PUBLISHED_INVALID");
            }
            return (media, null);
        });
        return error;
    }
}
