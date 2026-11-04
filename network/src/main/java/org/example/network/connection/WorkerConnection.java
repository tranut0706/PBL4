package org.example.network.connection;

import org.example.network.protocol.Message;

import java.io.*;
import java.net.Socket;

public class WorkerConnection {

    private final Socket socket;
    private final BufferedReader reader;
    private final PrintWriter writer;

    private String workerId;

    public WorkerConnection(
            Socket socket,
            String workerId
    ) throws IOException {

        this.socket = socket;
        this.workerId = workerId;

        this.reader =
                new BufferedReader(
                        new InputStreamReader(
                                socket.getInputStream()
                        )
                );

        this.writer =
                new PrintWriter(
                        socket.getOutputStream(),
                        true
                );
    }

    public String getWorkerId() {
        return workerId;
    }

    public void setWorkerId(String workerId) {
        this.workerId = workerId;
    }

    public synchronized void send(
            Message message
    ) {

        writer.println(
                message.serialize()
        );

        writer.flush();

        System.out.println(
                "[SEND -> "
                        + workerId
                        + "] "
                        + message
        );
    }

    public Message receive()
            throws IOException {

        String raw =
                reader.readLine();

        if (raw == null) {
            return null;
        }

        System.out.println(
                "[RECEIVE <- "
                        + workerId
                        + "] "
                        + raw
        );

        return Message.parse(raw);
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