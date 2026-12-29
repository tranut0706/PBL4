FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY backend backend
COPY core core
COPY network network
COPY worker worker
RUN mvn -B -DskipTests package dependency:copy-dependencies \
    -DincludeScope=runtime -DoutputDirectory=target/dependency

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/pbl4test-1.0-SNAPSHOT.jar app.jar
COPY --from=build /workspace/target/classes classes
COPY --from=build /workspace/target/dependency dependency
COPY backend/worker-entrypoint.sh worker-entrypoint.sh
RUN sed -i 's/\r$//' worker-entrypoint.sh && chmod 0555 worker-entrypoint.sh
EXPOSE 8080 9000
USER 10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
