// CI/CD pipeline of the QR ticketing system.
//
// Every push runs Checkout -> Build -> Test -> Build Docker Images -> Tag Images.
// On the main branch the pipeline also pushes the images to Docker Hub and
// deploys them to Kubernetes. Any failing test stops the pipeline, so nothing
// is pushed or deployed.
//
// Jenkins credentials used (never stored in Git):
//   dockerhub-credentials  Username/password  Docker Hub user + access token
//   kubeconfig             Secret file        kubeconfig of the Minikube/k3s cluster
//
// Jenkins agent requirements: docker, kubectl.

pipeline {
    agent any

    // Start automatically on every push (GitHub webhook -> /github-webhook/).
    // Polling is a fallback when Jenkins is not reachable from GitHub.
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
                    // Image version = Jenkins build number + Git commit, e.g. "42-1a2b3c4".
                    env.GIT_SHORT = sh(script: 'git rev-parse --short=7 HEAD', returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_SHORT}"
                    def branch = env.BRANCH_NAME ?: env.GIT_BRANCH ?: ''
                    env.IS_MAIN = (branch == 'main' || branch == 'origin/main').toString()
                    echo "Branch: ${branch} | image tag: ${env.IMAGE_TAG} | deploy: ${env.IS_MAIN}"
                }
            }
        }

        stage('Build') {
            parallel {
                stage('Backend') {
                    steps {
                        // Syntax check of every Python module.
                        sh 'python3 -m compileall -q backend/booking_service backend/validation_service'
                    }
                }
                stage('Frontend') {
                    steps {
                        sh '''
                            docker run --rm \
                                -v "$WORKSPACE/frontend:/app" -w /app \
                                node:22-alpine \
                                sh -c "npm ci --no-audit --no-fund && npm run build"
                        '''
                    }
                }
            }
        }

        stage('Test') {
            parallel {
                stage('Booking service') {
                    steps {
                        sh './ci/run-tests.sh booking_service'
                    }
                }
                stage('Validation service') {
                    steps {
                        sh './ci/run-tests.sh validation_service'
                    }
                }
                stage('Frontend lint') {
                    steps {
                        sh '''
                            docker run --rm \
                                -v "$WORKSPACE/frontend:/app" -w /app \
                                node:22-alpine \
                                sh -c "npm run lint"
                        '''
                    }
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build -t $BOOKING_IMAGE:$IMAGE_TAG    backend/booking_service
                    docker build -t $VALIDATION_IMAGE:$IMAGE_TAG backend/validation_service
                    docker build -t $FRONTEND_IMAGE:$IMAGE_TAG   frontend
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
                        for image in $BOOKING_IMAGE $VALIDATION_IMAGE $FRONTEND_IMAGE; do
                            docker tag $image:$IMAGE_TAG $DOCKERHUB_USER/$image:$IMAGE_TAG
                            docker tag $image:$IMAGE_TAG $DOCKERHUB_USER/$image:latest
                        done
                    '''
                }
            }
        }

        stage('Push Images') {
            when { environment name: 'IS_MAIN', value: 'true' }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKERHUB_USER',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh '''
                        echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USER" --password-stdin
                        for image in $BOOKING_IMAGE $VALIDATION_IMAGE $FRONTEND_IMAGE; do
                            docker push $DOCKERHUB_USER/$image:$IMAGE_TAG
                            docker push $DOCKERHUB_USER/$image:latest
                        done
                    '''
                }
            }
            post {
                always { sh 'docker logout || true' }
            }
        }

        stage('Deploy') {
            when { environment name: 'IS_MAIN', value: 'true' }
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKERHUB_USER',
                        passwordVariable: 'DOCKERHUB_TOKEN'
                    ),
                    file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG')
                ]) {
                    // Applies every manifest with the new image tag, then waits
                    // for the rolling update; a failed rollout fails the build.
                    sh 'REGISTRY="$DOCKERHUB_USER" TAG="$IMAGE_TAG" ./infrastructure/k8s/deploy.sh'
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline succeeded - images tagged ${env.IMAGE_TAG}."
        }
        failure {
            echo 'Pipeline failed - images were not pushed and nothing was deployed.'
        }
        always {
            // Free disk space on the agent: remove the images built by this run.
            sh '''
                docker image ls --format "{{.Repository}}:{{.Tag}}" \
                    | grep -E "(qr-ticketing-(booking-service|validation-service|frontend)):${IMAGE_TAG:-none}$" \
                    | xargs -r docker rmi || true
            '''
        }
    }
}
