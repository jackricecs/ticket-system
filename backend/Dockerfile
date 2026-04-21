# syntax=docker/dockerfile:1

FROM gradle:8.10-jdk21 AS build
WORKDIR /src
COPY settings.gradle.kts build.gradle.kts ./
# Warm dependency cache
RUN gradle --no-daemon dependencies -q || true
COPY src ./src
RUN gradle --no-daemon bootJar -x test

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd -r -u 1001 -g root app \
    && mkdir -p /data/attachments \
    && chown -R app:root /data
COPY --from=build /src/build/libs/*.jar /app/app.jar
USER 1001
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -Djava.security.egd=file:/dev/./urandom" \
    APP_UPLOAD_DIR=/data/attachments
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
