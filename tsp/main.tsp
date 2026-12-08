import "@typespec/http";
import "@typespec/openapi3";

using TypeSpec.Http;

@service(#{
  title: "Календарь звонков API",
})
namespace Calendar;

@route("/health")
@get
op health(): {
  status: "ok";
};
