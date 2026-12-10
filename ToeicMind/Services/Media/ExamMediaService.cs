using System.Text.RegularExpressions;
using Amazon.Runtime;
using ToeicMind.DTOs.Exams.Response;
using ToeicMind.Models.Exams;
using ToeicMind.Repositories.Exams;
using ToeicMind.Services.Exams;

namespace ToeicMind.Services.Media;

// Kiểm tra file, upload R2, ký link
public class ExamMediaService : IExamMediaService
{
    private readonly IExamContentRepository _repo;
    private readonly IExamRepository _exams;
    private readonly IMediaStorage _storage;
    private readonly IConfiguration _config;
    private readonly ILogger<ExamMediaService> _logger;

    public ExamMediaService(
        IExamContentRepository repo,
        IExamRepository exams,
        IMediaStorage storage,
        IConfiguration config,
        ILogger<ExamMediaService> logger
    )
    {
        _repo = repo;
        _exams = exams;
        _storage = storage;
        _config = config;
        _logger = logger;
    }

    public async Task<(MediaFileDto? Result, string? Error)> UploadAsync(
        int? examId,
        int? groupId,
        int? directionId,
        IFormFile file,
        string? altText,
        byte sortOrder,
        CancellationToken cancellationToken,
        int? clipId = null,
        string? fileName = null
    )
    {
        if (file.Length <= 0 || file.Length > 50 * 1024 * 1024 || sortOrder == 0 || altText?.Length > 300)
            return (null, "MEDIA_INVALID");
        await using var bytes = new MemoryStream();
        await file.CopyToAsync(bytes, cancellationToken);
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var (type, contentType) = MediaFileValidator.Detect(bytes.GetBuffer().AsSpan(0, (int)bytes.Length), extension);
        if (type is null)
            return (null, "MEDIA_TYPE_INVALID");
        var maxBytes =
            type == "AUDIO"
                ? _config.GetValue<long?>("Media:MaxAudioBytes") ?? 25 * 1024 * 1024
                : _config.GetValue<long?>("Media:MaxImageBytes") ?? 10 * 1024 * 1024;
        if (bytes.Length > maxBytes)
            return (null, "MEDIA_TOO_LARGE");
        string prefix;
        byte? partNo = null;
        QuestionGroup? group = null;
        ListeningClip? clip = null;
        if (groupId.HasValue && examId.HasValue && !directionId.HasValue)
        {
            group = await _repo.GetGroupAsync(examId.Value, groupId.Value);
            if (group is null)
                return (null, "GROUP_NOT_FOUND");
            if (type == "AUDIO" && group.PartNo > 4)
                return (null, "AUDIO_NOT_ALLOWED");
            partNo = group.PartNo;
            prefix = $"exams/{examId}/p{partNo}/{group.GroupOrder:D3}";
            if (clipId.HasValue)
            {
                if (type != "AUDIO")
                    return (null, "MEDIA_TYPE_INVALID");
                clip = await _repo.GetClipAsync(examId.Value, groupId.Value, clipId.Value);
                if (clip is null)
                    return (null, "CLIP_NOT_FOUND");
                prefix += $"/clips/{clipId}";
            }
        }
        else if (directionId.HasValue && !groupId.HasValue)
        {
            var direction = await _repo.GetDirectionAsync(directionId.Value);
            if (direction is null)
                return (null, "DIRECTION_NOT_FOUND");
            examId = direction.ExamId;
            prefix =
                $"directions/{examId?.ToString() ?? "default"}/{direction.Skill?.ToLowerInvariant() ?? $"p{direction.PartNo}"}";
        }
        else
        {
            return (null, "MEDIA_INVALID");
        }

        Exam? exam = null;
        if (examId.HasValue)
        {
            // CHG-015: đề đã có lượt làm hoặc đang xuất bản vẫn tải media được (thay tệp cũ cùng loại).
            exam = await _exams.GetExamAsync(examId.Value, false);
            if (exam is null || exam.IsDeleted)
                return (null, "EXAM_NOT_FOUND");
        }
        string slug;
        if (group is not null)
        {
            // Media nhóm/clip dùng tên theo quy tắc do FE gửi; tên sai (nhầm nhóm, nhầm clip) bị từ chối trước khi ghi
            // R2.
            slug = MediaFileNaming.GroupName(exam!.ExamCode, group);
            if (clip is not null)
                slug = MediaFileNaming.ClipName(slug, clip.SeqNo);
            if (!MediaFileNaming.Matches(fileName, slug))
                return (null, "MEDIA_FILE_NAME_INVALID");
        }
        else
        {
            slug = Regex.Replace(Path.GetFileNameWithoutExtension(file.FileName), "[^A-Za-z0-9_-]", "-").Trim('-');
            if (slug.Length > 40)
                slug = slug[..40];
            if (slug.Length == 0)
                slug = type.ToLowerInvariant();
        }
        var key = $"{prefix}/{slug}-{Guid.NewGuid():N}{extension}";
        var saved = false;
        try
        {
            bytes.Position = 0;
            await _storage.PutAsync(key, bytes, contentType!, cancellationToken);
            var (result, error) = await _repo.SaveMediaAsync(
                new MediaFile
                {
                    GroupId = clipId.HasValue ? null : groupId,
                    ClipId = clipId,
                    DirectionId = directionId,
                    PartNo = clipId.HasValue ? null : partNo,
                    MediaType = type,
                    StorageKey = key,
                    AltText = string.IsNullOrWhiteSpace(altText) ? null : altText.Trim(),
                    SortOrder = sortOrder,
                    CreatedAt = DateTime.UtcNow,
                },
                examId
            );
            saved = error is null;
            if (result is null)
                return (null, error);
            var dto = ExamContentMapper.ToDto(result);
            // Nhóm có liên kết với nhóm ở đề khác: chép tệp vừa tải sang các nhóm đó (lỗi từng nhóm không hủy tệp chính).
            if (group is not null)
            {
                var (copies, errors) = await MirrorAsync(group, clip, key, extension, result, cancellationToken);
                dto.LinkedCopies = copies;
                dto.LinkedErrors = errors.Count > 0 ? errors : null;
            }
            return (dto, null);
        }
        catch (Exception ex) when (IsStorageFailure(ex, cancellationToken))
        {
            _logger.LogError(
                ex,
                "R2 upload failed for {StorageKey}: {ErrorType} {ErrorCode} {HttpStatus}",
                key,
                ex.GetType().Name,
                (ex as AmazonServiceException)?.ErrorCode,
                (ex as AmazonServiceException)?.StatusCode
            );
            return (null, "STORAGE_UNAVAILABLE");
        }
        finally
        {
            if (!saved)
            {
                try
                {
                    // Không xóa khi DB đã commit hoặc không xác định được trạng thái commit.
                    if (!await _repo.IsMediaKeyRegisteredAsync(key))
                        await _storage.DeleteUncommittedAsync(key, CancellationToken.None);
                }
                catch
                {
                    _logger.LogError("R2 cleanup pending for unconfirmed upload {StorageKey}", key);
                }
            }
        }
    }

    // Chép audio chính, ảnh và audio cắt của nhóm nguồn (ngân hàng câu hỏi) sang nhóm của đề đang soạn: sao chép tệp
    // ngay trong R2 sang khóa mới theo tên của đề đích, rồi thay toàn bộ media của nhóm đích trong một giao dịch.
    // Nhóm nguồn có thể thuộc đề bất kỳ (kể cả đã xuất bản); chỉ đọc, không sửa nhóm nguồn.
    public async Task<(List<MediaFileDto>? Result, string? Error)> CopyFromGroupAsync(
        int examId,
        int groupId,
        int sourceGroupId,
        CancellationToken cancellationToken
    )
    {
        var exam = await _exams.GetExamAsync(examId, false);
        if (exam is null || exam.IsDeleted)
            return (null, "EXAM_NOT_FOUND");
        var group = await _repo.GetGroupAsync(examId, groupId);
        if (group is null)
            return (null, "GROUP_NOT_FOUND");
        var source = await _repo.GetSourceGroupAsync(sourceGroupId);
        if (source is null || source.GroupId == groupId)
            return (null, "SOURCE_GROUP_NOT_FOUND");
        if (
            source.PartNo != group.PartNo
            || source.Questions.Count(q => !q.IsDeleted) != group.Questions.Count(q => !q.IsDeleted)
        )
        {
            return (null, "SOURCE_GROUP_PART_MISMATCH");
        }

        var now = DateTime.UtcNow;
        var name = MediaFileNaming.GroupName(exam.ExamCode, group);
        var prefix = $"exams/{examId}/p{group.PartNo}/{group.GroupOrder:D3}";
        string Key(string folder, string slug, string sourceKey) =>
            $"{folder}/{slug}-{Guid.NewGuid():N}{Path.GetExtension(sourceKey).ToLowerInvariant()}";
        var plan = source
            .Media.Where(m => !m.IsDeleted && m.ClipId == null)
            .Select(m =>
                (
                    m.StorageKey,
                    Target: new MediaFile
                    {
                        GroupId = groupId,
                        PartNo = group.PartNo,
                        MediaType = m.MediaType,
                        StorageKey = Key(prefix, name, m.StorageKey),
                        AltText = m.AltText,
                        SortOrder = m.SortOrder,
                        CreatedAt = now,
                    }
                )
            )
            .ToList();
        // Audio cắt khớp theo thứ tự clip (seq) giữa nhóm nguồn và nhóm đích
        var targetClips = group
            .ListeningItems.Where(i => !i.IsDeleted)
            .SelectMany(i => i.Clips)
            .Where(c => !c.IsDeleted)
            .GroupBy(c => c.SeqNo)
            .ToDictionary(g => g.Key, g => g.First());
        foreach (
            var clip in source.ListeningItems.Where(i => !i.IsDeleted).SelectMany(i => i.Clips).Where(c => !c.IsDeleted)
        )
        {
            var media = clip.Media.FirstOrDefault(m => !m.IsDeleted);
            if (media is null || !targetClips.TryGetValue(clip.SeqNo, out var target))
                continue;
            plan.Add(
                (
                    media.StorageKey,
                    new MediaFile
                    {
                        ClipId = target.ClipId,
                        MediaType = "AUDIO",
                        StorageKey = Key(
                            $"{prefix}/clips/{target.ClipId}",
                            MediaFileNaming.ClipName(name, target.SeqNo),
                            media.StorageKey
                        ),
                        SortOrder = 1,
                        CreatedAt = now,
                    }
                )
            );
        }
        // Không có media nguồn vẫn chạy bước thay để xóa media cũ: nhóm mới có thể được khớp lại vào nhóm đã xóa ở
        // cùng vị trí (ExamNaturalKeyMatcher) và còn giữ audio/ảnh của nhóm cũ.
        var copied = new List<string>();
        var saved = false;
        try
        {
            foreach (var (sourceKey, target) in plan)
            {
                await _storage.CopyAsync(sourceKey, target.StorageKey, cancellationToken);
                copied.Add(target.StorageKey);
            }
            var (result, error) = await _repo.ReplaceGroupMediaAsync(
                examId,
                groupId,
                plan.Select(p => p.Target).ToList()
            );
            saved = error is null;
            return (result?.Select(ExamContentMapper.ToDto).ToList(), error);
        }
        catch (AmazonServiceException ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            _logger.LogError(ex, "R2 copy source missing for group {SourceGroupId}", sourceGroupId);
            return (null, "SOURCE_MEDIA_MISSING");
        }
        catch (Exception ex) when (ex is AmazonServiceException || IsStorageFailure(ex, cancellationToken))
        {
            _logger.LogError(
                ex,
                "R2 copy failed for group {SourceGroupId} → {GroupId}: {ErrorType} {ErrorCode}",
                sourceGroupId,
                groupId,
                ex.GetType().Name,
                (ex as AmazonServiceException)?.ErrorCode
            );
            return (null, "STORAGE_UNAVAILABLE");
        }
        finally
        {
            if (!saved)
            {
                foreach (var key in copied)
                {
                    try
                    {
                        if (!await _repo.IsMediaKeyRegisteredAsync(key))
                            await _storage.DeleteUncommittedAsync(key, CancellationToken.None);
                    }
                    catch
                    {
                        _logger.LogError("R2 cleanup pending for unconfirmed copy {StorageKey}", key);
                    }
                }
            }
        }
    }

    public async Task<(List<MediaSlotDto>? Result, string? Error)> GetSlotsAsync(int examId)
    {
        var exam = await _exams.GetExamAsync(examId, false);
        if (exam is null || exam.IsDeleted)
            return (null, "EXAM_NOT_FOUND");
        // Nhóm Part 1 hoặc có cờ hình/bảng bắt buộc có hình (sp_ValidateExam).
        var imageTags = (await _repo.GetCatalogAsync())
            .SpecialTags.Where(t => t.Code == "chart_or_table")
            .Select(t => t.SpecialTagId)
            .ToHashSet();
        var slots = new List<MediaSlotDto>();
        foreach (var group in await _repo.GetGroupsAsync(examId, null))
        {
            var name = MediaFileNaming.GroupName(exam.ExamCode, group);
            var path = $"/api/admin/exams/{examId}/groups/{group.GroupId}";
            MediaSlotDto Slot(string slot, string fileName, bool uploaded, string uploadPath, int? clipId = null) =>
                new()
                {
                    Slot = slot,
                    PartNo = group.PartNo,
                    GroupId = group.GroupId,
                    ClipId = clipId,
                    FileName = fileName,
                    Uploaded = uploaded,
                    UploadPath = uploadPath,
                };
            var media = group.Media.Where(m => !m.IsDeleted).ToList();
            if (group.PartNo <= 4)
                slots.Add(Slot("GROUP_AUDIO", name, media.Any(m => m.MediaType == "AUDIO"), $"{path}/media"));
            if (group.PartNo == 1 || group.Tags.Any(t => imageTags.Contains(t.SpecialTagId)))
                slots.Add(Slot("GROUP_IMAGE", name, media.Any(m => m.MediaType == "IMAGE"), $"{path}/media"));
            foreach (
                var clip in group
                    .ListeningItems.Where(i => !i.IsDeleted)
                    .SelectMany(i => i.Clips)
                    .Where(c => !c.IsDeleted)
                    .OrderBy(c => c.SeqNo)
            )
            {
                slots.Add(
                    Slot(
                        "CLIP_AUDIO",
                        MediaFileNaming.ClipName(name, clip.SeqNo),
                        clip.Media.Any(m => !m.IsDeleted),
                        $"{path}/segments/{clip.ClipId}/media",
                        clip.ClipId
                    )
                );
            }
        }
        return (slots, null);
    }

    public async Task<(SignedMediaUrlDto? Result, string? Error)> SignReadAsync(int id)
    {
        var media = await _repo.GetMediaAsync(id);
        if (media is null)
            return (null, "MEDIA_NOT_FOUND");
        try
        {
            var minutes = Math.Clamp(_config.GetValue<int?>("R2:SignedUrlMinutes") ?? 10, 1, 60);
            var (url, expiresAt) = await _storage.SignReadAsync(media.StorageKey, TimeSpan.FromMinutes(minutes));
            return (
                new()
                {
                    MediaId = id,
                    Url = url,
                    ExpiresAt = expiresAt,
                },
                null
            );
        }
        catch (Exception ex) when (IsStorageFailure(ex, CancellationToken.None))
        {
            _logger.LogError(ex, "R2 sign read failed for media {MediaId}: {ErrorType}", id, ex.GetType().Name);
            return (null, "STORAGE_UNAVAILABLE");
        }
    }

    // Lỗi hạ tầng R2 (cấu hình, mạng, bị từ chối quyền, hết thời gian chờ) trả STORAGE_UNAVAILABLE thay vì 500; hủy do
    // client thì để nguyên.
    private static bool IsStorageFailure(Exception ex, CancellationToken cancellationToken) =>
        ex
            is AmazonClientException
                or HttpRequestException
                or InvalidOperationException
                or IOException
                or TimeoutException
        || (ex is OperationCanceledException && !cancellationToken.IsCancellationRequested);

    public Task<string?> DeleteAsync(int id) => _repo.DeleteMediaAsync(id);

    // CHG-015: chép tệp vừa tải của nhóm (hoặc audio cắt theo thứ tự clip) sang các nhóm cùng họ ở đề khác, đặt tên
    // theo mã đề và số câu của nhóm đích. Tệp cũ cùng loại của nhóm đích được thay như khi tải trực tiếp.
    private async Task<(int Copies, List<string> Errors)> MirrorAsync(
        QuestionGroup group,
        ListeningClip? clip,
        string sourceKey,
        string extension,
        MediaFile source,
        CancellationToken cancellationToken
    )
    {
        var errors = new List<string>();
        var copies = 0;
        foreach (var target in await _repo.GetLinkedGroupsAsync(group.GroupId))
        {
            var label = $"đề {target.Exam.ExamCode}";
            int? clipId = null;
            var name = MediaFileNaming.GroupName(target.Exam.ExamCode, target);
            var prefix = $"exams/{target.ExamId}/p{target.PartNo}/{target.GroupOrder:D3}";
            if (clip is not null)
            {
                var targetClip = target
                    .ListeningItems.Where(i => !i.IsDeleted)
                    .SelectMany(i => i.Clips)
                    .FirstOrDefault(c => !c.IsDeleted && c.SeqNo == clip.SeqNo);
                if (targetClip is null)
                {
                    errors.Add($"{label}: chưa có clip thứ {clip.SeqNo}, lưu nội dung trước rồi tải lại.");
                    continue;
                }
                clipId = targetClip.ClipId;
                name = MediaFileNaming.ClipName(name, targetClip.SeqNo);
                prefix += $"/clips/{clipId}";
            }
            var key = $"{prefix}/{name}-{Guid.NewGuid():N}{extension}";
            var saved = false;
            try
            {
                await _storage.CopyAsync(sourceKey, key, cancellationToken);
                var (_, error) = await _repo.SaveMediaAsync(
                    new MediaFile
                    {
                        GroupId = clipId.HasValue ? null : target.GroupId,
                        ClipId = clipId,
                        PartNo = clipId.HasValue ? null : target.PartNo,
                        MediaType = source.MediaType,
                        StorageKey = key,
                        AltText = source.AltText,
                        SortOrder = source.SortOrder,
                        CreatedAt = DateTime.UtcNow,
                    },
                    target.ExamId
                );
                saved = error is null;
                if (saved)
                    copies++;
                else
                    errors.Add($"{label}: {ApiErrorText(error!)}");
            }
            catch (Exception ex) when (ex is AmazonServiceException || IsStorageFailure(ex, cancellationToken))
            {
                _logger.LogError(ex, "R2 mirror failed {SourceKey} → {StorageKey}", sourceKey, key);
                errors.Add($"{label}: chưa chép được tệp (kho lưu trữ lỗi), tải lại để thử lại.");
            }
            finally
            {
                if (!saved)
                {
                    try
                    {
                        if (!await _repo.IsMediaKeyRegisteredAsync(key))
                            await _storage.DeleteUncommittedAsync(key, CancellationToken.None);
                    }
                    catch
                    {
                        _logger.LogError("R2 cleanup pending for unconfirmed mirror {StorageKey}", key);
                    }
                }
            }
        }
        return (copies, errors);
    }

    private static string ApiErrorText(string code) =>
        code == "EXAM_PUBLISHED_INVALID" ? "đề đang xuất bản sẽ thiếu điều kiện xuất bản" : code;
}
