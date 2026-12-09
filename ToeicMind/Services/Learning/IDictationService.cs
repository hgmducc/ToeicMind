namespace ToeicMind.Services.Learning;

public interface IDictationService
{
    Task<DictationOverviewDto> GetOverviewAsync(int? userId);
    Task<List<DictationExamDto>> GetExamsAsync(int? userId, int examSetId);
    Task<DictationTopicsDto> GetTopicsAsync(int? userId, DictationTopicsRequestDto query);
    Task<DictationItemPageDto> GetItemsAsync(int? userId, DictationItemListRequestDto query);
    Task<(DictationItemDetailDto? Result, string? Error)> GetItemAsync(int userId, int itemId);
    Task<(DictationProgressDto? Result, string? Error)> SaveProgressAsync(
        int userId,
        int itemId,
        SaveDictationProgressRequestDto dto
    );
}
