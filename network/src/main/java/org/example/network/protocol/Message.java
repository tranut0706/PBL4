package org.example.network.protocol;

public class Message {
    private final MessageType type;

    private final String[] data;

    public Message(MessageType type, String... data) {
        this.data = data;
        this.type = type;
    }

    public MessageType getType() {
        return type;
    }

    public String[] getData() {
        return data;
    }

    public String getData(int index) {
        return data[index];
    }

    public String serialize() {
        StringBuilder builder = new StringBuilder(type.name());

        for (String value : data) {
            builder.append("|").append(value);
        }

        return builder.toString();
    }

    public static Message parse(String raw) {
        String[] parts = raw.split("\\|" , -1);

        MessageType type1 = MessageType.valueOf(parts[0]);

        String[] data = new String[parts.length - 1];

        System.arraycopy(
                parts, 1, data, 0, data.length
        );
        return new Message(type1, data);
    }
    @Override
    public String toString() {
        return serialize();
    }
}
