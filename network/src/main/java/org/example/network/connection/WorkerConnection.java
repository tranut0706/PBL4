package org.example.network.connection;

import org.example.network.protocol.Message;

import java.io.*;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;

public class WorkerConnection {

    private final Socket socket;
    private final BufferedReader reader;
    private final PrintWriter writer;

    private String workerId;
    private Consumer<Message> receiveObserver = message -> {};
    private Consumer<Message> sendObserver = message -> {};

    public WorkerConnection(
            Socket socket,
            String workerId
    ) throws IOException {

        this.socket = socket;
        this.workerId = workerId;

        this.reader =
                new BufferedReader(
                        new InputStreamReader(
                                socket.getInputStream(),
                                StandardCharsets.UTF_8
                        )
                );

        this.writer =
                new PrintWriter(
                        new OutputStreamWriter(
                                socket.getOutputStream(),
                                StandardCharsets.UTF_8
                        ),
                        true
                );
    }

    public String getWorkerId() {
        return workerId;
    }

    public void setWorkerId(String workerId) {
        this.workerId = workerId;
    }

    public void setMessageObservers(Consumer<Message> receiveObserver, Consumer<Message> sendObserver) {
        this.receiveObserver = receiveObserver != null ? receiveObserver : message -> {};
        this.sendObserver = sendObserver != null ? sendObserver : message -> {};
    }

    public synchronized void send(
            Message message
    ) {

        writer.println(
                message.serialize()
        );

        writer.flush();
        if (writer.checkError()) {
            throw new UncheckedIOException(
                    new IOException("Failed to send message to worker " + workerId)
            );
        }
        sendObserver.accept(message);

        if (message.getType() != org.example.network.protocol.MessageType.HEARTBEAT_ACK) {
            System.out.println(
                    "[SEND -> "
                            + workerId
                            + "] "
                            + message
            );
        }
    }

    public Message receive()
            throws IOException {

        String raw =
                reader.readLine();

        if (raw == null) {
            return null;
        }

        Message message = Message.parse(raw);
        if (message.getType() != org.example.network.protocol.MessageType.HEARTBEAT) {
            System.out.println(
                    "[RECEIVE <- "
                            + workerId
                            + "] "
                            + raw
            );
        }
        receiveObserver.accept(message);
        return message;
    }

    public void close()
            throws IOException {

        socket.close();
    }

    public boolean isConnected() {

        return socket.isConnected()
                && !socket.isClosed();
    }
}
