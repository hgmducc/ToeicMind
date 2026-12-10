namespace ToeicMind.Services.Media;

public interface IMediaStorage
{
    Task PutAsync(string key, Stream content, string contentType, CancellationToken cancellationToken = default);
    Task DeleteUncommittedAsync(string key, CancellationToken cancellationToken = default);

    // Sao chép tệp ngay trong kho (không tải về máy chủ API); dùng khi lấy nhóm câu từ ngân hàng sang đề khác.
    Task CopyAsync(string sourceKey, string targetKey, CancellationToken cancellationToken = default);
    Task<(string Url, DateTime ExpiresAt)> SignReadAsync(string key, TimeSpan lifetime);
}
