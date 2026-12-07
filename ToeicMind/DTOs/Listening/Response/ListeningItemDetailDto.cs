namespace ToeicMind.DTOs.Listening.Response;

public class ListeningItemDetailDto
{
    public ListeningItemSummaryDto Item { get; set; } = new();
    public List<ListeningClipAdminDto> Clips { get; set; } = [];
}
