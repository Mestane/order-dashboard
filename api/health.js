export function GET() {
    return Response.json({
        status: "UP",
        service: "order-dashboard",
        timestamp: new Date().toISOString(),
    });
}
