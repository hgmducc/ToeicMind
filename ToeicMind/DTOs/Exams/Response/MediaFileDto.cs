using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Exams.Response;

public class MediaFileDto
{
    public int MediaId { get; set; }
    public string MediaType { get; set; } = string.Empty;
    public string StorageKey { get; set; } = string.Empty;
    public string? AltText { get; set; }
    public byte SortOrder { get; set; }

    // CHG-015: số nhóm cùng họ ở đề khác đã nhận tệp này, và lỗi khi chép sang nhóm nào đó (tệp chính vẫn đã lưu)
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public int LinkedCopies { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<string>? LinkedErrors { get; set; }
}
