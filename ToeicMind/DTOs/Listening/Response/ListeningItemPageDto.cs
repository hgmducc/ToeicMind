namespace ToeicMind.DTOs.Listening.Response;

public class ListeningItemPageDto
{
    public List<ListeningItemSummaryDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}
