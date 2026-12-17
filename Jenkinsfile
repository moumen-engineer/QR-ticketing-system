// CI/CD pipeline of the QR ticketing system (Windows Jenkins agent).
// Agent requirements: git, docker (Docker Desktop), kubectl, PowerShell.
// Credentials: dockerhub-credentials (user + token), kubeconfig (secret file).
pipeline {
    agent any

    triggers {
        githubPush()
        pollSCM('H/5 * * * *')
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 45, unit: 'MINUTES')
    }

    environment {
        BOOKING_IMAGE    = 'qr-ticketing-booking-service'
        VALIDATION_IMAGE = 'qr-ticketing-validation-service'
        FRONTEND_IMAGE   = 'qr-ticketing-frontend'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT = bat(script: '@git rev-parse --short=7 HEAD', returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_SHORT}"
                    def branch = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    env.IS_MAIN = (branch == 'main' || branch == 'origin/main').toString()
                    echo "Branch: ${branch} | image tag: ${env.IMAGE_TAG} | deploy: ${env.IS_MAIN}"
                }
            }
        }

        stage('Build') {
            steps {
                // Syntax check of both services, then install and build the frontend.
                bat 'docker run --rm -v "%WORKSPACE%/backend:/src" python:3.12-slim python -m compileall -q /src'
                bat 'docker build --target build -t qr-frontend-ci:%IMAGE_TAG% frontend'
            }
        }

        stage('Test') {
            parallel {
                stage('Booking service') {
                    steps {
                        bat 'docker run --rm -v "%WORKSPACE%/backend/booking_service:/app" -w /app -e DB_ENGINE=sqlite -e DJANGO_SECRET_KEY=ci-only-insecure-key -e PYTHONDONTWRITEBYTECODE=1 python:3.12-slim sh -c "pip install -q --retries 10 --timeout 120 -r requirements.txt && python manage.py makemigrations --check --dry-run && python manage.py test --noinput -v 2"'
                    }
                }
                stage('Validation service') {
                    steps {
                        bat 'docker run --rm -v "%WORKSPACE%/backend/validation_service:/app" -w /app -e DB_ENGINE=sqlite -e DJANGO_SECRET_KEY=ci-only-insecure-key -e PYTHONDONTWRITEBYTECODE=1 python:3.12-slim sh -c "pip install -q --retries 10 --timeout 120 -r requirements.txt && python manage.py makemigrations --check --dry-run && python manage.py test --noinput -v 2"'
                    }
                }
                stage('Frontend lint') {
                    steps {
                        bat 'docker run --rm qr-frontend-ci:%IMAGE_TAG% npm run lint'
                    }
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                bat 'docker build -t %BOOKING_IMAGE%:%IMAGE_TAG% backend/booking_service'
                bat 'docker build -t %VALIDATION_IMAGE%:%IMAGE_TAG% backend/validation_service'
                bat 'docker build -t %FRONTEND_IMAGE%:%IMAGE_TAG% frontend'
            }
        }

        stage('Tag Images') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN')]) {
                    bat '''
                        for %%i in (%BOOKING_IMAGE% %VALIDATION_IMAGE% %FRONTEND_IMAGE%) do (
                            docker tag %%i:%IMAGE_TAG% %DOCKERHUB_USER%/%%i:%IMAGE_TAG% || exit /b 1
                            docker tag %%i:%IMAGE_TAG% %DOCKERHUB_USER%/%%i:latest || exit /b 1
                        )
                    '''
                }
            }
        }

        stage('Push Images') {
            when { environment name: 'IS_MAIN', value: 'true' }
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN')]) {
                    bat 'echo %DOCKERHUB_TOKEN%| docker login -u %DOCKERHUB_USER% --password-stdin'
                    bat '''
                        for %%i in (%BOOKING_IMAGE% %VALIDATION_IMAGE% %FRONTEND_IMAGE%) do (
                            docker push %DOCKERHUB_USER%/%%i:%IMAGE_TAG% || exit /b 1
                            docker push %DOCKERHUB_USER%/%%i:latest || exit /b 1
                        )
                    '''
                }
            }
            post {
                always { bat 'docker logout' }
            }
        }

        stage('Deploy') {
            when { environment name: 'IS_MAIN', value: 'true' }
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN'),
                    file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG')
                ]) {
                    bat 'powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/k8s/deploy.ps1'
                }
            }
        }
    }

    post {
        success { echo "Pipeline succeeded - images tagged ${env.IMAGE_TAG}." }
        failure { echo 'Pipeline failed - check the first red stage.' }
        always {
            bat 'docker rmi qr-frontend-ci:%IMAGE_TAG% %BOOKING_IMAGE%:%IMAGE_TAG% %VALIDATION_IMAGE%:%IMAGE_TAG% %FRONTEND_IMAGE%:%IMAGE_TAG% || exit /b 0'
        }
    }
}
