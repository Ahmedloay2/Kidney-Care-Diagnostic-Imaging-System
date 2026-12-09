using NephroCare.Infrastructure.Services.Hl7;
using static NephroCare.UnitTests.Hl7.Hl7TestData;

namespace NephroCare.UnitTests.Hl7;

public class MshHeaderTests
{
    [Fact]
    public void Reads_parties_type_control_id_and_version()
    {
        var msh = MshHeader.TryRead(Adt());

        Assert.Equal(new MshHeader("HIS", "HOSPITAL", "NEPHROCARE", "NEPHROCARE", "ADT", "A04", "MSG0001", "2.5"), msh);
        Assert.Equal("ADT^A04", msh!.MessageType);
    }

    [Fact]
    public void Works_with_other_separators_and_leading_whitespace()
    {
        var msh = MshHeader.TryRead("\r\n MSH#$~\\&#APP#FAC#NEPHROCARE#NEPHROCARE###adt$a04#ID-9#P#2.5$x\rPID#1");

        Assert.NotNull(msh);
        Assert.Equal("ADT^A04", msh.MessageType);
        Assert.Equal("ID-9", msh.ControlId);
        Assert.Equal("2.5", msh.Version);
    }

    [Fact]
    public void Missing_trigger_gives_the_bare_code()
    {
        var msh = MshHeader.TryRead("MSH|^~\\&|HIS|H|NEPHROCARE|N|||QRY|7|P|2.5");

        Assert.Equal("QRY", msh!.MessageType);
    }

    [Theory]
    [InlineData("")]
    [InlineData("hello world")]
    [InlineData("PID|1||123")]
    [InlineData("MSH|")]
    public void Returns_null_for_text_that_is_not_an_hl7_message(string raw) =>
        Assert.Null(MshHeader.TryRead(raw));
}
