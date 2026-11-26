namespace ToeicMind.Repositories.Learning;

/// <summary>Hợp đồng truy cập bộ từ cá nhân của người học (xem UserVocabularyRepository).</summary>
public interface IUserVocabularyRepository
{
    Task<(List<UserVocabularyDto> Items, int TotalCount)> ListAsync(int userId, UserVocabularyListRequestDto query);
    Task<bool> SystemVocabularyExistsAsync(int vocabId);
    Task<bool> QuestionExistsAsync(int questionId);
    Task<bool> ExistsAsync(int userId, int setId, int? vocabId, string? customWord);
    Task<List<UserVocabSetDto>> ListSetsAsync(int userId);
    Task<bool> SetExistsAsync(int userId, int setId);
    Task<bool> SetNameTakenAsync(int userId, string name, int? exceptSetId);
    Task<UserVocabSetDto> AddSetAsync(UserVocabSet entity);
    Task RenameSetAsync(int userId, int setId, string name, DateTime now);
    Task<bool> DeleteSetAsync(int userId, int setId);
    Task<UserVocabularyDto> AddAsync(UserVocabulary entity);
    Task<bool> DeleteAsync(int userId, int userVocabId);
}
