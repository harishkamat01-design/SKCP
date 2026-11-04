
/*
Your existing class has success: true/false.
We are now standardizing it to exactly what you requested:
status = SUCCESS/FAILURE        rather than          success=true/false
data
message
timestamp

*/
package com.skcp.common;
import java.time.LocalDateTime;
public class ApiResponse<T>
{


    private String status; // RESPONSE STATUS
    private T data; // RESPONSE DATA
    private String message; // RESPONSE MESSAGE
    private LocalDateTime timestamp;       // TIMESTAMP

    // DEFAULT CONSTRUCTOR
    public ApiResponse()
    {
    }

    // PRIVATE CONSTRUCTOR
    private ApiResponse(
            String status,
            T data,
            String message
    )
    {
        this.status = status;
        this.data = data;
        this.message = message;
        this.timestamp = LocalDateTime.now();
    }

    // SUCCESS RESPONSE
    public static <T> ApiResponse<T> success(
            String message,
            T data
    )
    {
        return new ApiResponse<>(
                "SUCCESS",
                data,
                message
        );
    }

    // FAILURE RESPONSE
    public static <T> ApiResponse<T> failure(
            String message
    )
    {
        return new ApiResponse<>(
                "FAILURE",
                null,
                message
        );
    }


    // GETTERS
    public String getStatus()
    {
        return status;
    }


    public T getData()
    {
        return data;
    }


    public String getMessage()
    {
        return message;
    }


    public LocalDateTime getTimestamp()
    {
        return timestamp;
    }


  // SETTERS
    public void setStatus(String status)
    {
        this.status = status;
    }


    public void setData(T data)
    {
        this.data = data;
    }


    public void setMessage(String message)
    {
        this.message = message;
    }


    public void setTimestamp(LocalDateTime timestamp)
    {
        this.timestamp = timestamp;
    }

}
