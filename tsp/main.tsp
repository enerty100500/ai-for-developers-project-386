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
