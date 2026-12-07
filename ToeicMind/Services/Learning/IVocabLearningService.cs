using ToeicMind.DTOs.Learning.Request;
using ToeicMind.DTOs.Learning.Response;

namespace ToeicMind.Services.Learning;

public interface IVocabLearningService
{
    Task<VocabOverviewDto> GetOverviewAsync(int? userId);
    Task<List<VocabExamDto>> GetExamsAsync(int? userId, int examSetId);
    Task<VocabWordPageDto> GetWordsAsync(int userId, VocabWordListRequestDto query);
    Task<VocabStudySessionDto> GetStudySessionAsync(int userId, VocabStudyRequestDto query);
    Task<(VocabReviewResultDto? Result, string? Error)> ReviewAsync(int userId, int vocabId, ReviewVocabRequestDto dto);
}
