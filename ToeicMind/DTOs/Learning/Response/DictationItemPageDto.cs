namespace ToeicMind.DTOs.Learning.Response;

public class DictationItemPageDto
{
    public List<DictationItemDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}
