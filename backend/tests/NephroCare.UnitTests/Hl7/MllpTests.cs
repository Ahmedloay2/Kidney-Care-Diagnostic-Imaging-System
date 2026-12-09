using System.Text;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Services.Hl7;

namespace NephroCare.UnitTests.Hl7;

public class MllpTests
{
    private static MemoryStream StreamOf(params byte[][] parts) => new(parts.SelectMany(p => p).ToArray());

    [Fact]
    public void Frame_wraps_utf8_bytes_in_start_and_end_blocks()
    {
        var framed = Mllp.Frame("MSH|é");

        Assert.Equal(0x0B, framed[0]);
        Assert.Equal([0x1C, 0x0D], framed[^2..]);
        Assert.Equal("MSH|é", Encoding.UTF8.GetString(framed[1..^2]));
    }

    [Fact]
    public async Task Read_returns_consecutive_messages_then_null_at_the_end()
    {
        using var stream = StreamOf(Mllp.Frame("first"), Mllp.Frame("second ü"));

        Assert.Equal("first", await Mllp.ReadAsync(stream, CancellationToken.None));
        Assert.Equal("second ü", await Mllp.ReadAsync(stream, CancellationToken.None));
        Assert.Null(await Mllp.ReadAsync(stream, CancellationToken.None));
    }

    [Fact]
    public async Task Read_skips_noise_before_the_start_block_and_accepts_a_missing_cr()
    {
        using var stream = StreamOf("noise\r\n"u8.ToArray(), [0x0B], "body"u8.ToArray(), [0x1C]);

        Assert.Equal("body", await Mllp.ReadAsync(stream, CancellationToken.None));
    }

    [Fact]
    public async Task Read_throws_when_the_connection_closes_inside_a_message()
    {
        using var stream = StreamOf([0x0B], "cut off"u8.ToArray());

        await Assert.ThrowsAsync<InvalidDataException>(() => Mllp.ReadAsync(stream, CancellationToken.None));
    }

    [Fact]
    public async Task Read_rejects_a_message_over_one_megabyte()
    {
        using var stream = StreamOf([0x0B], new byte[Mllp.MaxMessageBytes + 1]);

        await Assert.ThrowsAsync<InvalidDataException>(() => Mllp.ReadAsync(stream, CancellationToken.None));
    }

    [Theory]
    [InlineData("AA", Hl7AckCode.AA)]
    [InlineData("AE", Hl7AckCode.AE)]
    [InlineData("AR", Hl7AckCode.AR)]
    [InlineData("CA", Hl7AckCode.AA)]
    [InlineData("CE", Hl7AckCode.AE)]
    [InlineData("CR", Hl7AckCode.AR)]
    public void ReadAck_maps_original_and_enhanced_codes(string msa1, Hl7AckCode expected)
    {
        var (code, text) = Mllp.ReadAck($"MSH|^~\\&|HIS|HOSPITAL|NEPHROCARE|NEPHROCARE|||ACK|1|P|2.5\rMSA|{msa1}|NC-1|Some text\r");

        Assert.Equal(expected, code);
        Assert.Equal("Some text", text);
    }

    [Theory]
    [InlineData("MSH|^~\\&|HIS|HOSPITAL|||||ACK|1|P|2.5\r")]
    [InlineData("MSH|^~\\&|HIS|HOSPITAL|||||ACK|1|P|2.5\rMSA|ZZ|NC-1\r")]
    [InlineData("garbage")]
    public void ReadAck_returns_no_code_without_a_valid_msa(string ack) =>
        Assert.Null(Mllp.ReadAck(ack).Code);
}
