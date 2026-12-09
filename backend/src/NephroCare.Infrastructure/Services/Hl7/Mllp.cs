using System.Text;
using NephroCare.Domain.Enums;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>
/// MLLP framing: &lt;VT&gt; message &lt;FS&gt;&lt;CR&gt; (0x0B ... 0x1C 0x0D). Messages are UTF-8.
/// </summary>
public static class Mllp
{
    public const byte StartBlock = 0x0B;
    public const byte EndBlock = 0x1C;
    public const byte CarriageReturn = 0x0D;
    public const int MaxMessageBytes = 1024 * 1024;                   // 1 MB is far above any message we handle

    public static byte[] Frame(string message)
    {
        var body = Encoding.UTF8.GetBytes(message);
        var framed = new byte[body.Length + 3];
        framed[0] = StartBlock;
        body.CopyTo(framed, 1);
        framed[^2] = EndBlock;
        framed[^1] = CarriageReturn;
        return framed;
    }

    /// <summary>
    /// Reads the next framed message. Bytes before the start block are skipped. Returns null when the stream
    /// ends before a message starts; throws <see cref="InvalidDataException"/> on a cut or oversized message.
    /// </summary>
    public static async Task<string?> ReadAsync(Stream stream, CancellationToken cancellationToken)
    {
        var buffer = new byte[1];
        var started = false;
        using var body = new MemoryStream();

        while (true)
        {
            var read = await stream.ReadAsync(buffer, cancellationToken);
            if (read == 0)
            {
                if (!started) return null;
                throw new InvalidDataException("Connection closed in the middle of an MLLP message.");
            }

            var b = buffer[0];
            if (!started)
            {
                if (b == StartBlock) started = true;
                continue;
            }

            if (b == EndBlock)
            {
                // the trailing CR is not read here: the next ReadAsync skips everything
                // before a start block, and waiting for it would hang on a peer that omits it
                return Encoding.UTF8.GetString(body.GetBuffer(), 0, (int)body.Length);
            }

            if (b == StartBlock) { body.SetLength(0); continue; }     // a new frame restarts the message
            body.WriteByte(b);
            if (body.Length > MaxMessageBytes)
                throw new InvalidDataException("MLLP message is larger than 1 MB.");
        }
    }

    /// <summary>Reads MSA-1 (and MSA-3) from an ACK. Enhanced codes CA/CE/CR count as AA/AE/AR.</summary>
    public static (Hl7AckCode? Code, string? Text) ReadAck(string ack)
    {
        var segments = ack.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries);
        var msh = segments.FirstOrDefault(s => s.StartsWith("MSH", StringComparison.Ordinal));
        var separator = msh is { Length: > 3 } ? msh[3] : '|';
        var msa = segments.FirstOrDefault(s => s.StartsWith("MSA" + separator, StringComparison.Ordinal));
        if (msa is null) return (null, null);

        var fields = msa.Split(separator);
        var code = fields.Length > 1 ? fields[1].Trim().ToUpperInvariant() : "";
        var text = fields.Length > 3 && fields[3].Length > 0 ? fields[3] : null;
        Hl7AckCode? parsed = code switch
        {
            "AA" or "CA" => Hl7AckCode.AA,
            "AE" or "CE" => Hl7AckCode.AE,
            "AR" or "CR" => Hl7AckCode.AR,
            _ => null
        };
        return (parsed, text);
    }
}
