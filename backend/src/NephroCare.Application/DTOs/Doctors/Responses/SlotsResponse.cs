namespace NephroCare.Application.DTOs.Doctors;

public class SlotsResponse
{
    public DateOnly Date { get; set; }
    public List<SlotResponse> Slots { get; set; } = [];
}

public class SlotResponse
{
    public DateTime StartsAt { get; set; }      // UTC
    public bool Available { get; set; }
}