namespace ToeicMind.Services.Learning;

public interface IUserVocabularyService
{
    Task<UserVocabularyPageDto> ListAsync(int userId, UserVocabularyListRequestDto query);
    Task<(UserVocabularyDto? Result, string? Error)> SaveAsync(int userId, SaveUserVocabularyRequestDto dto);
    Task<string?> DeleteAsync(int userId, int userVocabId);
    Task<List<UserVocabSetDto>> ListSetsAsync(int userId);
    Task<(UserVocabSetDto? Result, string? Error)> CreateSetAsync(int userId, SaveUserVocabSetRequestDto dto);
    Task<(UserVocabSetDto? Result, string? Error)> RenameSetAsync(
        int userId,
        int setId,
        SaveUserVocabSetRequestDto dto
    );
    Task<string?> DeleteSetAsync(int userId, int setId);
}
