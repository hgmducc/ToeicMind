namespace ToeicMind.DTOs.Learning.Response;

public class PlacementStatusDto
{
    public bool Available { get; set; }
    public PlacementTestInfoDto? Test { get; set; }
    public int? InProgressAttemptId { get; set; }
    public PlacementResultDto? LastResult { get; set; }
}
