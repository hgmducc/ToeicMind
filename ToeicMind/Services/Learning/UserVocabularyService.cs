using ToeicMind.Repositories.Learning;

namespace ToeicMind.Services.Learning;

public class UserVocabularyService : IUserVocabularyService
{
    private readonly IUserVocabularyRepository _repo;

    public UserVocabularyService(IUserVocabularyRepository repo) => _repo = repo;

    public async Task<UserVocabularyPageDto> ListAsync(int userId, UserVocabularyListRequestDto query)
    {
        var (items, total) = await _repo.ListAsync(userId, query);
        return new UserVocabularyPageDto
        {
            Items = items,
            TotalCount = total,
            Page = query.Page,
            PageSize = query.PageSize,
        };
    }

    public async Task<(UserVocabularyDto? Result, string? Error)> SaveAsync(
        int userId,
        SaveUserVocabularyRequestDto dto
    )
    {
        var word = dto.CustomWord?.Trim();
        var meaning = dto.CustomMeaning?.Trim();
        var system = dto.VocabId.HasValue && string.IsNullOrEmpty(word) && string.IsNullOrEmpty(meaning);
        var custom = !dto.VocabId.HasValue && !string.IsNullOrEmpty(word) && !string.IsNullOrEmpty(meaning);
        if (!system && !custom)
            return (null, "VOCAB_INVALID");
        if (dto.UserVocabSetId is not { } setId)
            return (null, "VOCAB_SET_REQUIRED");
        if (!await _repo.SetExistsAsync(userId, setId))
            return (null, "VOCAB_SET_NOT_FOUND");
        if (system && !await _repo.SystemVocabularyExistsAsync(dto.VocabId!.Value))
            return (null, "VOCAB_SOURCE_NOT_FOUND");
        if (dto.SourceQuestionId.HasValue && !await _repo.QuestionExistsAsync(dto.SourceQuestionId.Value))
            return (null, "SOURCE_QUESTION_NOT_FOUND");
        if (await _repo.ExistsAsync(userId, setId, system ? dto.VocabId : null, system ? null : word))
            return (null, "VOCAB_EXISTS");
        var saved = await _repo.AddAsync(
            new UserVocabulary
            {
                UserId = userId,
                UserVocabSetId = setId,
                VocabId = system ? dto.VocabId : null,
                CustomWord = system ? null : word,
                CustomMeaning = system ? null : meaning,
                CustomExample =
                    system || string.IsNullOrWhiteSpace(dto.CustomExample) ? null : dto.CustomExample.Trim(),
                SourceQuestionId = dto.SourceQuestionId,
                CreatedAt = DateTime.UtcNow,
            }
        );
        return (saved, null);
    }

    public async Task<string?> DeleteAsync(int userId, int userVocabId) =>
        await _repo.DeleteAsync(userId, userVocabId) ? null : "VOCAB_NOT_FOUND";

    public Task<List<UserVocabSetDto>> ListSetsAsync(int userId) => _repo.ListSetsAsync(userId);

    public async Task<(UserVocabSetDto? Result, string? Error)> CreateSetAsync(
        int userId,
        SaveUserVocabSetRequestDto dto
    )
    {
        var name = dto.Name.Trim();
        if (name.Length == 0)
            return (null, "VOCAB_SET_NAME_INVALID");
        if (await _repo.SetNameTakenAsync(userId, name, null))
            return (null, "VOCAB_SET_EXISTS");
        var now = DateTime.UtcNow;
        return (
            await _repo.AddSetAsync(
                new UserVocabSet
                {
                    UserId = userId,
                    Name = name,
                    CreatedAt = now,
                    UpdatedAt = now,
                }
            ),
            null
        );
    }

    public async Task<(UserVocabSetDto? Result, string? Error)> RenameSetAsync(
        int userId,
        int setId,
        SaveUserVocabSetRequestDto dto
    )
    {
        var name = dto.Name.Trim();
        if (name.Length == 0)
            return (null, "VOCAB_SET_NAME_INVALID");
        if (!await _repo.SetExistsAsync(userId, setId))
            return (null, "VOCAB_SET_NOT_FOUND");
        if (await _repo.SetNameTakenAsync(userId, name, setId))
            return (null, "VOCAB_SET_EXISTS");
        await _repo.RenameSetAsync(userId, setId, name, DateTime.UtcNow);
        return ((await _repo.ListSetsAsync(userId)).First(s => s.UserVocabSetId == setId), null);
    }

    public async Task<string?> DeleteSetAsync(int userId, int setId) =>
        await _repo.DeleteSetAsync(userId, setId) ? null : "VOCAB_SET_NOT_FOUND";
}
