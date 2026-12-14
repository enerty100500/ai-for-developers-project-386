import "@typespec/http";
import "@typespec/openapi3";

using TypeSpec.Http;

@service(#{
  title: "Календарь звонков API",
})
@server("/", "Same origin")
namespace Calendar;

@route("/health")
@get
op health(): {
  status: "ok";
};

model EventType {
  id: string;
  title: string;
  description: string;
  @minValue(1)
  durationMinutes: integer;
}

@error
model TemporaryUnavailable {
  @statusCode statusCode: 503;
  @body body: {
    code: "TEMPORARY_UNAVAILABLE";
    message: string;
  };
}

@route("/event-types")
@get
op listEventTypes(): EventType[] | TemporaryUnavailable;

model AvailableSlot {
  startsAt: utcDateTime;
  endsAt: utcDateTime;
}

model EventTypeAvailability {
  dateFrom: plainDate;
  dateTo: plainDate;
  timeZone: "Europe/Moscow";
  slots: AvailableSlot[];
}

@error
model EventTypeNotFound {
  @statusCode statusCode: 404;
  @body body: {
    code: "EVENT_TYPE_NOT_FOUND";
    message: string;
  };
}

@route("/event-types/{eventTypeId}/slots")
@get
op listEventTypeSlots(@path eventTypeId: string):
  EventTypeAvailability | EventTypeNotFound | TemporaryUnavailable;
