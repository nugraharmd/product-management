# syntax=docker/dockerfile:1
# Build stage (JDK 21 + the Maven wrapper pinned in .mvn/wrapper: the image
# build uses exactly the Maven version developers use locally).
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY pom.xml mvnw ./
COPY .mvn ./.mvn
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src ./src
# Tests run as part of the image build, so a broken build never ships.
# (They are unit/web-slice tests: no database or Redis needed.)
RUN ./mvnw -B -q clean package

# Runtime stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
