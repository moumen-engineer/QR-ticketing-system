
pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        BOOKING_IMAGE = 'qr-ticketing-booking-service'
        VALIDATION_IMAGE = 'qr-ticketing-validation-service'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build') {
            steps {
                sh '''
                    python3 -m compileall -q \
                        backend/booking_service \
                        backend/validation_service
                '''
            }
        }

        stage('Test') {
            steps {
                sh '''
                    docker run --rm \
                        -v "$WORKSPACE/backend/booking_service:/app" \
                        -w /app python:3.12-slim \
                        sh -c "pip install --no-cache-dir --retries 10 --timeout 120 -r requirements.txt psycopg2-binary && python manage.py test accounts"

                    docker run --rm \
                        -v "$WORKSPACE/backend/validation_service:/app" \
                        -w /app python:3.12-slim \
                        sh -c "pip install --no-cache-dir --retries 10 --timeout 120 -r requirements.txt psycopg2-binary && python manage.py test validation"
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build \
                        -t $BOOKING_IMAGE:$BUILD_NUMBER \
                        -f backend/booking_service/Dockerfile \
                        backend/booking_service

                    docker build \
                        -t $VALIDATION_IMAGE:$BUILD_NUMBER \
                        -f backend/validation_service/Dockerfile \
                        backend/validation_service
                '''
            }
        }

        stage('Tag Images') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKERHUB_USER',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh '''
                        docker tag $BOOKING_IMAGE:$BUILD_NUMBER \
                            $DOCKERHUB_USER/$BOOKING_IMAGE:$BUILD_NUMBER

                        docker tag $VALIDATION_IMAGE:$BUILD_NUMBER \
                            $DOCKERHUB_USER/$VALIDATION_IMAGE:$BUILD_NUMBER

                        docker tag $BOOKING_IMAGE:$BUILD_NUMBER \
                            $DOCKERHUB_USER/$BOOKING_IMAGE:latest

                        docker tag $VALIDATION_IMAGE:$BUILD_NUMBER \
                            $DOCKERHUB_USER/$VALIDATION_IMAGE:latest
                    '''
                }
            }
        }

        stage('Push Images') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKERHUB_USER',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh '''
                        echo "$DOCKERHUB_TOKEN" | docker login \
                            -u "$DOCKERHUB_USER" --password-stdin

                        docker push $DOCKERHUB_USER/$BOOKING_IMAGE:$BUILD_NUMBER
                        docker push $DOCKERHUB_USER/$BOOKING_IMAGE:latest

                        docker push $DOCKERHUB_USER/$VALIDATION_IMAGE:$BUILD_NUMBER
                        docker push $DOCKERHUB_USER/$VALIDATION_IMAGE:latest

                        docker logout
                    '''
                }
            }
        }
    }
}
