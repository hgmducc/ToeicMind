namespace ToeicMind.Services.Learning;

// NotModified = trả 304
public record PlayResult<T>(T? Value, string? Error, string? ETag = null, bool NotModified = false)
{
    public static PlayResult<T> Fail(string error) => new(default, error);
}
