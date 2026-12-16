pipeline {
    agent { label 'docker' }
    options {
        disableConcurrentBuilds(abortPrevious: true)
    }

    environment {
        AWS_REGION = 'ap-south-1'
        ECR_REPO = '521870877885.dkr.ecr.ap-south-1.amazonaws.com'   // eqx-dev
        GOOGLE_CHAT_WEBHOOK_URL = 'https://chat.googleapis.com/v1/spaces/AAAApDxURgA/messages?key=AIzaSyDdI0hCZtE6vySjMm-WEfRq3CPzqKqqsHI&token=ayajkdVUtdsxtNjaXpplwDeLDPwJ2iAjra9xE3wxjuU'
        CREDENTIAL_ID = "stashfin2-github-jenkins-integrate"
        GIT_REPO_URLS = 'github.com/stashfin2/infraverse.git'
    }

    stages {
        stage('Clone Infraverse') {
            steps {
                script {
                    withCredentials([usernamePassword(credentialsId: "stashfin2-github-jenkins-integrate", usernameVariable: 'GITHUB_APP_ID', passwordVariable: 'GITHUB_APP_TOKEN')]) {
                        sh "rm -rf infraverse && git clone --branch eqx-dev-deployment https://${GITHUB_APP_ID}:${GITHUB_APP_TOKEN}@github.com/stashfin2/infraverse.git"
                    }
                    sh 'ls -l infraverse'
                }
            }
        }
        stage('Load Pipeline') {
            steps {
                script {
                    infra = load "${env.WORKSPACE}/infraverse/Jenkinsfile-eqx.groovy"
                    infra.executePipeline()
                }
            }
        }
    }
}
